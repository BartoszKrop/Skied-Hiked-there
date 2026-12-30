/* ===== kto jedzie po mapie w filmie z dnia na nartach (14m-spacer, nrFilmPlan): narciarz albo snowboardzista =====
   Pole 64 × 64, stopy na wysokości 54. W zjeździe widok od tyłu (kamera leci za nim), na wyciągu z profilu.
   WKZ.svg(id, stan, {lean, cr, sp, t}): stan = zjazd, stoi albo rodzaj wyciągu; lean −1…1 pochylenie w skręcie, cr 0…1 przysiad, sp ile śniegu spod nart */
const WKZ = (() => {
  const PAL = {
    narciarz: {
      kurtka: "#e23d28",
      cien: "#b92c1a",
      spodnie: "#23304a",
      spod2: "#2f3f60",
      kask: "#ffb92e",
      pas: "#1c2740",
      narta: "#1f74d8",
      skora: "#f3c69c",
      but: "#11182a",
      kij: "#5a6275",
      rek: "#1c2740"
    },
    snowboard: {
      kurtka: "#7a4fd0",
      cien: "#5d38ab",
      spodnie: "#3a4152",
      spod2: "#4b5468",
      kask: "#2a2f45",
      pas: "#ff9d2e",
      narta: "#ff8a1f",
      skora: "#f3c69c",
      but: "#1b1f2e",
      kij: "#5a6275",
      rek: "#2a2f45"
    }
  };
  let NK = PAL.narciarz,
    SB = false;
  const pt = p => p[0].toFixed(2) + " " + p[1].toFixed(2),
    rot = (p, a, o = [0, 0]) => {
      const s = Math.sin(a),
        c = Math.cos(a),
        x = p[0] - o[0],
        y = p[1] - o[1];
      return [o[0] + x * c - y * s, o[1] + x * s + y * c];
    },
    ln = (c, w, ...p) => `<path d="M${p.map(pt).join("L")}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const ik = (a, b, l1, l2, s) => {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.01),
      k = (l1 * l1 - l2 * l2 + d * d) / (2 * d),
      h = Math.sqrt(Math.max(0, l1 * l1 - k * k)),
      n = Math.hypot(dx, dy) || 1;
    return [a[0] + (dx / n) * k - (dy / n) * h * s, a[1] + (dy / n) * k + (dx / n) * h * s];
  };
  function zjazd(lean, cr) {
    const G = [32 - lean * 7, 53],
      hip = [32 + lean * 3.2, 53 - 17.3 + Math.abs(lean) * 2.6 + cr * 6.5],
      sh = [32 + lean * (6 - cr * 1.5), hip[1] - 12 + cr * 4.5],
      hd = [sh[0] + lean * 0.8, sh[1] - 6.3 + cr * 1.2];
    const th = lean * 0.95,
      fL = [G[0] - 4.6, G[1] + lean * 1.6],
      fR = [G[0] + 4.6, G[1] - lean * 1.6];
    const ski = q => {
      const a = rot([0, -25], th),
        b = rot([0, 11], th),
        e = rot([0, -28.5], th);
      return ln(NK.narta, 3, [q[0] + b[0], q[1] + b[1] * 0.62], [q[0] + a[0], q[1] + a[1] * 0.62], [q[0] + e[0], q[1] + e[1] * 0.62]);
    };
    const leg = (q, s, c) => {
      const h = [hip[0] + s * 2.3, hip[1] + 1],
        k = ik(h, [q[0], q[1] - 2], 8.5, 8.5, -s * (cr > 0.5 ? 0.8 : 0.45));
      return ln(c, 5.2, h, k, [q[0], q[1] - 3]) + ln(NK.but, 5, [q[0], q[1] - 3.2], [q[0], q[1] - 1]);
    };
    const arm = s => {
      const a = [sh[0] + s * 4.6, sh[1] + 1.5],
        wide = cr > 0.75 ? 3.5 : 9.5 - cr * 2,
        h = [sh[0] + s * wide + lean * 1.5, sh[1] + (cr > 0.75 ? 8 : 9.5) - s * lean * 3.5],
        e = ik(a, h, 5.6, 5.6, s * -1);
      const tip = cr > 0.75 ? [h[0] + s * 5, h[1] + 3.5] : [h[0] + s * 7 - lean * 2, Math.min(56, h[1] + 12.5 + s * lean * 3)];
      return [ln(NK.kij, 1.5, h, tip), ln(NK.cien, 4, a, e, h) + `<circle cx="${h[0]}" cy="${h[1]}" r="2.3" fill="${NK.rek}"/>`];
    };
    const L = arm(-1),
      R = arm(1),
      ang = (Math.atan2(sh[0] - hip[0], hip[1] - sh[1]) * 180) / Math.PI,
      H = hip[1] - sh[1];
    const tul = `<g transform="translate(${hip[0]} ${hip[1]}) rotate(${ang})"><path d="M-5 2.2Q-6 ${-H * 0.5} -6.2 ${-H + 1.5}Q-6 ${-H - 2.4} -2.5 ${-H - 2.4}H2.5Q6 ${-H - 2.4} 6.2 ${-H + 1.5}Q6 ${-H * 0.5} 5 2.2Q0 3.8 -5 2.2Z" fill="${NK.kurtka}"/><path d="M-5.6 ${-H * 0.42}Q0 ${-H * 0.42 + 1.8} 5.6 ${-H * 0.42}" fill="none" stroke="#fff" stroke-width="1.5"/></g>`;
    const gl = `<g transform="translate(${hd[0]} ${hd[1]}) rotate(${lean * 9})"><path d="M-5 1.5Q-5.4 -5.2 0 -5.2T5 1.5Q4.6 4.4 0 4.4T-5 1.5Z" fill="${NK.kask}"/><path d="M-5 -.2Q0 1.6 5 -.2" fill="none" stroke="${NK.pas}" stroke-width="2"/></g>`;
    return (
      L[0] + R[0] + ski(fL) + ski(fR) + leg(fL, -1, lean < 0 ? NK.spod2 : NK.spodnie) + leg(fR, 1, lean < 0 ? NK.spodnie : NK.spod2) + L[1] + R[1] + tul + gl
    );
  }
  /* deska: stoi bokiem, ręce szeroko dla równowagi, skręt = pochylenie na krawędź palców albo pięt */
  function deska(lean, cr) {
    const a = 0.98 + lean * 0.5,
      d = [Math.sin(a), -Math.cos(a) * 0.62],
      G = [32 - lean * 4, 52],
      P = k => [G[0] + d[0] * k, G[1] + d[1] * k];
    const hip = [32 + lean * 2.6 - 1, 52 - 14.6 + cr * 5],
      sh = [hip[0] + 1.5 + lean * 2.4, hip[1] - 11.6 + cr * 2],
      hd = [sh[0] + 1.4 + lean * 0.6, sh[1] - 6.4];
    const t = P(-17),
      n = P(17),
      t2 = [t[0] - d[0] * 2.6, t[1] - d[1] * 2.6 - 1.8],
      n2 = [n[0] + d[0] * 2.6, n[1] + d[1] * 2.6 - 1.8];
    const leg = (q, s, c) => {
      const h = [hip[0] + s * 2, hip[1] + 1],
        k = ik(h, [q[0], q[1] - 2.4], 8.6, 8.6, -s * 0.75);
      return ln(c, 5.4, h, k, [q[0], q[1] - 3.4]) + ln(NK.but, 5.4, [q[0], q[1] - 3.4], [q[0] + 0.4, q[1] - 1.6]);
    };
    const arm = (s, c) => {
      const o = [sh[0] + s * 3.8, sh[1] + 1.6],
        h = [sh[0] + s * 13 + lean * 2, sh[1] + (s > 0 ? 4.6 : 7.4) - s * lean * 3.4],
        e = ik(o, h, 6, 6, s * -0.7);
      return ln(c, 4, o, e, h) + `<circle cx="${h[0]}" cy="${h[1]}" r="2.3" fill="${NK.rek}"/>`;
    };
    const ang = (Math.atan2(sh[0] - hip[0], hip[1] - sh[1]) * 180) / Math.PI,
      H = hip[1] - sh[1];
    return (
      ln(NK.narta, 4.6, t2, t, n, n2) +
      arm(1, NK.cien) +
      leg(P(7.4), 1, NK.spod2) +
      leg(P(-7.4), -1, NK.spodnie) +
      `<g transform="translate(${hip[0]} ${hip[1]}) rotate(${ang})"><path d="M-4.600 3.200Q-5.600 ${-H * 0.5} -5.400 ${-H + 1.5}Q-5.200 ${-H - 2.4} -2 ${-H - 2.4}H2Q5.200 ${-H - 2.4} 5.400 ${-H + 1.5}Q5.600 ${-H * 0.5} 4.600 3.200Q0 4.600 -4.600 3.200Z" fill="${NK.kurtka}"/><path d="M-5.200 ${-H * 0.4}Q0 ${-H * 0.4 + 1.6} 5.200 ${-H * 0.4}" fill="none" stroke="#fff" stroke-width="1.5"/></g>` +
      arm(-1, NK.cien) +
      `<g transform="translate(${hd[0]} ${hd[1]}) rotate(${lean * 8})"><path d="M-4.800 1.500Q-5.200 -5.200 0 -5.200T5 .5Q5 4.200 .4 4.300T-4.800 1.500Z" fill="${NK.kask}"/><path d="M-1 -.4Q2.500 .8 5.200 -.8" fill="none" stroke="${NK.pas}" stroke-width="2.600" stroke-linecap="round"/></g>`
    );
  }
  /* śnieg spod krawędzi, po zewnętrznej stronie skrętu */
  const pyl = (lean, t, sp) => {
    const A = (Math.max(0, Math.abs(lean) - 0.3) / 0.7) * sp;
    if (A < 0.03) return "";
    const s = -Math.sign(lean);
    let o = "";
    for (let i = 0; i < 9; i++) {
      const r = k => {
          const q = Math.sin(i * k + 3.1) * 43758.5;
          return q - Math.floor(q);
        },
        a = (t * (1.7 + r(7.7)) + r(1.3)) % 1,
        x = 32 - lean * 8 + s * (3 + a * (15 + r(4.1) * 10)),
        y = 54 - Math.sin(a * 2.6) * (4 + r(9.2) * 9) + a * 3;
      o += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(1 + 2.3 * r(2.2) * (1 - a * 0.4) + a).toFixed(1)}" fill="${i % 3 ? "#fff" : "#cfe0f7"}" opacity="${((1 - a) * A).toFixed(2)}"/>`;
    }
    return o;
  };
  /* na wyciągu */
  const siedzi = (x, y, skis = 1) =>
    `<g transform="translate(${x} ${y})">${skis ? (SB ? ln(NK.narta, 4.2, [-3.5, 20], [17, 14.8], [21.5, 12]) : ln(NK.narta, 2.6, [1.5, 17.6], [17.5, 16.2], [20, 14.6])) : ""}${ln(NK.spodnie, 5.2, [0, 0], [8.5, 1.2], [9, 11])}${ln(NK.but, 5, [9, 12], [10.2, 14.5])}<path d="M-4 2Q-5.4 -10 -1.5 -12.5H2Q5 -12 4.4 -6L4 2Z" fill="${NK.kurtka}"/><path d="M-4.4 -4.4H4.3" stroke="#fff" stroke-width="1.5"/>${ln(NK.cien, 3.8, [0.8, -9.5], [4.6, -4.8], [9.5, -5])}<path d="M-4.4 -16.5Q-4.4 -22.6 1 -22.6T6 -17.2L5.4 -14Q3.6 -12.6 .6 -12.8T-4.4 -16.5Z" fill="${NK.skora}"/><path d="M-4.8 -15Q-5.4 -23.6 1 -23.6 5.6 -23.6 6.3 -19L-.4 -18.6-.8 -14.2Q-3.6 -13.6 -4.8 -15Z" fill="${NK.kask}"/><path d="M.6 -18.4H6.6" stroke="${NK.pas}" stroke-width="2.8" stroke-linecap="round"/></g>`;
  const lina = `<path d="M4 9.500L60 -1.500" stroke="#3d4759" stroke-width="1.700" stroke-linecap="round"/>`,
    buj = s => `<g class="buj">${s}</g>`;
  const glowa = () =>
    `<g transform="translate(31.500 37)"><path d="M-4.400 -16.500Q-4.400 -22.600 1 -22.600T6 -17.200L5.400 -14Q3.600 -12.600 .6 -12.800T-4.400 -16.500Z" fill="${NK.skora}"/><path d="M-4.800 -15Q-5.400 -23.600 1 -23.600 5.600 -23.600 6.300 -19L-.4 -18.600-.8 -14.200Q-3.600 -13.600 -4.800 -15Z" fill="${NK.kask}"/><path d="M.6 -18.400H6.600" stroke="${NK.pas}" stroke-width="2.800" stroke-linecap="round"/></g>`;
  const bokiem = reka =>
    `${SB ? ln(NK.narta, 4.4, [15, 56], [47, 52.6], [50.5, 49.8]) : ln(NK.narta, 2.8, [19, 55.5], [45, 52.5], [48, 50.4])}${ln(NK.spod2, 5, [30, 38], [33.5, 45.5], [31, 52])}${ln(NK.spodnie, 5.2, [31, 38], [36.5, 45], [34.5, 51.5])}${ln(NK.but, 4.8, [34.5, 51.5], [36.5, 52.2])}<path d="M27 39.500Q25.500 27 29.500 24.500H33Q36.600 25 35.800 31L35 39.500Z" fill="${NK.kurtka}"/><path d="M27 33H35.500" stroke="#fff" stroke-width="1.500"/>${ln(NK.cien, 3.8, ...reka)}${glowa()}`;
  const kabina = () =>
    `<rect x="11" y="16.500" width="42" height="37" rx="9" fill="#e23d28"/><rect x="15" y="21" width="34" height="18" rx="4.500" fill="#dcebfb"/><g transform="translate(26 42) scale(.82)"><path d="M-6 0V-8Q-6 -12 -2 -12H3Q7 -12 7 -8V0Z" fill="${SB ? NK.kurtka : "#1f74d8"}"/><path d="M-4.400 -16.500Q-4.400 -22 1 -22T6 -16.500 3 -12 -4.400 -16.500Z" fill="${NK.skora}"/><path d="M-4.800 -15.500Q-5.400 -23.600 1 -23.600 5.600 -23.600 6.300 -19L-.4 -18.600Z" fill="${NK.kask}"/><path d="M.6 -18.200H6.400" stroke="${NK.pas}" stroke-width="2.600" stroke-linecap="round"/></g><path d="M11 39H53V44.500Q53 53.500 44 53.500H20Q11 53.500 11 44.500Z" fill="#e23d28"/><path d="M11.500 43.500H52.500" stroke="#fff" stroke-width="2"/><path d="M32 21V53" stroke="#b92c1a" stroke-width="1.400"/>`;
  const WYC = {
    krzeslo: () =>
      lina +
      buj(
        `<path d="M32 4V15Q32 18 28 18H21.500Q18.500 18 18.500 21V41" fill="none" stroke="#3d4759" stroke-width="2.400" stroke-linecap="round"/><rect x="29" y="1.500" width="6" height="5" rx="1.600" fill="#3d4759"/>${siedzi(26, 40)}<path d="M19 43.200H33.500" stroke="#3d4759" stroke-width="3.400" stroke-linecap="round"/><path d="M20 35.500H37.500V41" fill="none" stroke="#8a94a8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`
      ),
    gondola: () =>
      lina +
      buj(
        `<path d="M32 4V17" stroke="#3d4759" stroke-width="2.600"/><rect x="28.500" y="1.500" width="7" height="5" rx="1.600" fill="#3d4759"/>${kabina()}${SB ? `<path d="M57 25V51" stroke="${NK.narta}" stroke-width="4.200" stroke-linecap="round"/>` : `<path d="M55 26V50M57.800 28V50" stroke="${NK.narta}" stroke-width="1.800" stroke-linecap="round"/>`}`
      ),
    kolejka: () =>
      `<path d="M5 57.500H59" stroke="#3d4759" stroke-width="2.200" stroke-linecap="round"/><circle cx="21" cy="54.500" r="2.600" fill="#3d4759"/><circle cx="43" cy="54.500" r="2.600" fill="#3d4759"/>${kabina()}`,
    orczyk: () =>
      lina +
      `<path d="M46 1.300L30 34" stroke="#8a94a8" stroke-width="1.500"/><path d="M27 31.500L31.500 38" stroke="#3d4759" stroke-width="3" stroke-linecap="round"/>` +
      bokiem([
        [31.5, 27.5],
        [37, 31],
        [40.5, 27]
      ]),
    talerzyk: () =>
      lina +
      `<ellipse cx="26.500" cy="39.500" rx="2" ry="4" fill="#3d4759"/>` +
      bokiem([
        [31.5, 27.5],
        [36, 32.5],
        [38.5, 28]
      ]) +
      `<path d="M47 1.100L38.500 28 33 39" fill="none" stroke="#8a94a8" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round"/>`,
    lina: () =>
      `<path d="M4 34L60 24" stroke="#3d4759" stroke-width="1.700" stroke-linecap="round"/>` +
      bokiem([
        [31.5, 27.5],
        [36, 32],
        [41, 27.5]
      ]),
    tasma: () =>
      `<path d="M8 59.500H56" stroke="#3d4759" stroke-width="4" stroke-linecap="round"/><path d="M12 59.500H54" stroke="#8a94a8" stroke-width="1.200" stroke-dasharray="3 4"/>` +
      bokiem([
        [31.5, 27.5],
        [33.5, 33],
        [37.5, 36]
      ])
  };
  /* rodzaj wyciągu z OpenStreetMap (psInfo(p).t) → rysunek */
  const RODZ = {
    cable_car: "gondola",
    gondola: "gondola",
    mixed_lift: "gondola",
    chair_lift: "krzeslo",
    drag_lift: "orczyk",
    "t-bar": "orczyk",
    "j-bar": "orczyk",
    platter: "talerzyk",
    rope_tow: "lina",
    magic_carpet: "tasma",
    funicular: "kolejka",
    railway: "kolejka"
  };
  const KEY = "skibeen.wkz",
    N = { narciarz: "Narciarz", snowboard: "Snowboardzista" };
  return {
    N,
    KEY,
    lift: t => RODZ[t] || "krzeslo",
    wyc: st => !!WYC[st],
    /* długie, spokojne łuki: 0…1 obrotu fazy → pochylenie */
    luk: ph => (0.62 * Math.tanh(1.9 * Math.sin(ph))) / Math.tanh(1.9),
    id() {
      try {
        const k = localStorage.getItem(KEY);
        return N[k] ? k : "narciarz";
      } catch (e) {
        return "narciarz";
      }
    },
    svg(id, st, o = {}) {
      NK = PAL[id] || PAL.narciarz;
      SB = id === "snowboard";
      const l = o.lean || 0,
        W = WYC[st],
        b = W ? W() : SB ? deska(l, o.cr || 0) : zjazd(l, o.cr || 0);
      return `<svg class="wkf nx${W ? " bok" : ""}" viewBox="0 0 64 64" aria-hidden="true">${W ? "" : `<ellipse cx="${32 - l * 5}" cy="55" rx="15" ry="3" fill="rgba(12,24,56,.25)"/>`}<g class="o" stroke-width="3">${b.replace(/stroke-width="([\d.]+)"/g, (m, x) => `stroke-width="${+x + 3}"`)}</g><g>${b}</g>${W ? "" : pyl(l, o.t || 0, o.sp || 0)}</svg>`;
    }
  };
})();
