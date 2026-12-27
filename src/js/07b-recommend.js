/* === „Gdzie jechać dalej”: podobieństwo do ośrodków, które ktoś odwiedził i dobrze ocenił (zima, kraje alpejskie) === */
/* Wzór: przewidywana ocena = 3,5 + wagi wszystkich × cechy + efekt ośrodka + Twoje wagi × cechy + podobieństwo.
   Cechy: wielkość, wysokość, udział łatwych i czarnych tras.
   Siły wag wynikają z ocen ważności 1–10 od właściciela (13.12.2026). Wagi wszystkich i efekt ośrodka liczą się
   z ocen społeczności (RATE.w), Twoje wagi i podobieństwo z Twoich ocen. Przy małej liczbie ocen wagi są
   ściągane do zera, więc na starcie decyduje podobieństwo, potem coraz bardziej dane. */
const REC = { all: false, q: "" };
const REC_CC = ["AT", "CH", "FR", "IT", "DE", "SI", "LI"];
const REC_W = { size: 7, elev: 9, easy: 7, black: 4, place: 7 }; // co znaczy „podobny ośrodek” (ważność 1–10)
const REC_L = { w: 20, b: 2 }; // siła ściągania do zera: wagi wszystkich, efekt ośrodka
const REC_P = [1, 0.26, 0.33, 0.26, 0.15]; // jak mocno Twoje oceny mogą ruszyć: średnią, wielkość, wysokość, łatwe, czarne
const REC_CT = { been: 0.1, share: 0.1 }; // lekki plus za kraj, w którym już byłeś (większy, im częściej)
const recAlpine = r => r.c.split(",").some(c => REC_CC.includes(c));
// własna ocena w skali 1–5: tier, potem gwiazdki, sama wizyta = umiarkowanie dobrze
function recScore(v) {
  return (v.t && { S: 5, A: 4.5, B: 4, C: 3, D: 2 }[v.t]) || v.r || 4;
}
function recSim(a, b) {
  const size = Math.exp(-((Math.log(a.k / b.k) / 0.6) ** 2)),
    elev = Math.exp(-(((a.e - b.e) / 450) ** 2)),
    cc = a.c.split(",").some(c => b.c.split(",").includes(c)),
    reg = cc && a.r === b.r,
    fa = recFeat(a),
    fb = recFeat(b),
    known = Array.isArray(a.d) && Array.isArray(b.d), // bez danych o trasach: neutralnie
    mix = i => (known ? Math.exp(-(((fa[i] - fb[i]) / 1.2) ** 2)) : 0.5),
    W = REC_W,
    sum = W.size + W.elev + W.easy + W.black + W.place;
  const s = W.size * size + W.elev * elev + W.easy * mix(3) + W.black * mix(4) + W.place * (reg ? 1 : cc ? 4 / 7 : 0);
  return { size, elev, cc, reg, s: s / sum };
}
// cechy ośrodka względem typowego alpejskiego (brak danych o trasach = typowy)
function recFeat(r) {
  const clip = x => Math.max(-2, Math.min(2, x)),
    T = Array.isArray(r.d) ? r.d.reduce((a, b) => a + b, 0) : 0;
  return [
    1,
    clip(Math.log((r.k || 65) / 65) / 0.7),
    clip(((r.e || 2400) - 2400) / 500),
    T ? clip(((r.d[0] + r.d[1]) / T - 0.42) / 0.2) : 0,
    T ? clip((r.d[3] / T - 0.11) / 0.1) : 0
  ];
}
// im pewniejsza informacja, tym mniejszy szum: tier > gwiazdki > samo „Byłem”
const recNoise = v => (v.t ? 0.6 : v.r ? 0.8 : 3);
// układ równań A·x = y (eliminacja Gaussa; A dodatnio określona dzięki dodatkowi na przekątnej)
function recSolve(A, y) {
  const n = y.length,
    M = A.map((row, i) => [...row, y[i]]);
  for (let c = 0; c < n; c++)
    for (let r = c + 1; r < n; r++) {
      const f = M[r][c] / M[c][c];
      for (let j = c; j <= n; j++) M[r][j] -= f * M[c][j];
    }
  const x = Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) x[r] = (M[r][n] - x.reduce((t, v, j) => t + (j > r ? M[r][j] * v : 0), 0)) / M[r][r];
  return x;
}
// wagi wszystkich, wyuczone na średnich ocenach społeczności; zwraca bazową ocenę ośrodka
function recBase() {
  const R = RATE.w || {},
    A = REC_P.map((_, i) => REC_P.map((_, j) => (i === j ? REC_L.w : 0))),
    y = REC_P.map(() => 0);
  WINTER.R.forEach(r => {
    const q = R[r.id];
    if (!q || !q.n) return;
    const x = recFeat(r),
      n = Math.min(q.n, 20);
    x.forEach((xi, i) => {
      y[i] += n * xi * (q.a - 3.5);
      x.forEach((xj, j) => (A[i][j] += n * xi * xj));
    });
  });
  const w = recSolve(A, y);
  return r => {
    const q = R[r.id],
      base = 3.5 + recFeat(r).reduce((t, x, i) => t + x * w[i], 0);
    return q && q.n ? base + (q.n / (q.n + REC_L.b)) * (q.a - base) : base; // efekt ośrodka
  };
}
function recList(n) {
  const seen = WINTER.R.filter(r => wVisits[r.id] && wVisits[r.id].s === "v"),
    liked = seen.filter(r => recScore(wVisits[r.id]) > 3.5);
  if (!liked.length) return { liked: 0, items: [] };
  const base = recBase(),
    Z = seen.map(recFeat),
    // powiązanie dwóch ośrodków: wspólne cechy (z nich wynikają Twoje wagi) + ogólne podobieństwo
    link = (za, a, j) => za.reduce((t, x, k) => t + x * REC_P[k] * Z[j][k], 0) + recSim(a, seen[j]).s,
    // regresja grzbietowa na tym, o ile Twoje oceny odbiegają od bazowych
    taste = recSolve(
      seen.map((a, i) => seen.map((b, j) => link(Z[i], a, j) + (i === j ? recNoise(wVisits[a.id]) : 0))),
      seen.map(r => recScore(wVisits[r.id]) - base(r))
    );
  const L = WINTER.R.filter(r => recAlpine(r) && !wVisits[r.id])
    .map(r => {
      const z = recFeat(r),
        cc = r.c.split(","),
        home = seen.filter(s => s.c.split(",").some(c => cc.includes(c))).length / seen.length,
        score = base(r) + taste.reduce((t, a, j) => t + a * link(z, r, j), 0) + (home ? REC_CT.been + REC_CT.share * home : 0);
      return { r, score };
    })
    .sort((a, b) => b.score - a.score || b.r.k - a.r.k);
  const items = L.slice(0, n);
  return { liked: liked.length, fav: liked, items };
}
/* powód jednym zdaniem: najbardziej podobny z lubianych i jedna cecha, która go odróżnia (kolejno wg wagi: wysokość, wielkość, region, czarne) */
function recWhy(r, liked) {
  const s = liked.slice().sort((a, b) => recSim(r, b).s - recSim(r, a).s)[0];
  if (!s) return "";
  const black = x => (Array.isArray(x.d) ? x.d[3] / (x.d.reduce((a, b) => a + b, 0) || 1) : null),
    X = s.n;
  if (r.e && s.e && Math.abs(r.e - s.e) >= 250) return `Jak ${X}, tylko ${r.e > s.e ? "wyżej" : "niżej"}: do ${r.e} m`;
  if (r.k && s.k && (r.k > s.k * 1.3 || r.k < s.k * 0.75)) return `Jak ${X}, tylko ${r.k > s.k ? "większy" : "mniejszy"}: ${r.k} km tras`;
  if (recSim(r, s).reg) return `Jak ${X}, z tego samego regionu`;
  if (black(r) != null && black(s) != null && black(r) - black(s) >= 0.06) return `Jak ${X}, ale z większą liczbą czarnych tras`;
  return `Podobny do ${X}`;
}
// pod nazwą: powód, pasek tras wg trudności (jak na karcie ośrodka) i ocena użytkowników
function recInfo(x, liked) {
  const r = x.r,
    d = r.d,
    T = Array.isArray(d) ? d.reduce((a, b) => a + b, 0) : 0,
    q = (RATE.w || {})[r.id],
    why = recWhy(r, liked);
  return `${why ? `<div class="tm rcw">${esc(why)}</div>` : ""}${T ? `<span class="dbar">${d.map((n, k) => (n ? `<i class="sb${k}" style="flex:${n}"></i>` : "")).join("")}</span>` : ""}${q && q.n ? `<div class="tm">${tr("Użytkownicy")}: ★&nbsp;${q.a.toFixed(1)} (${q.n})</div>` : ""}`;
}
function recHtml() {
  if (MODE !== "w" || RO) return "";
  const { liked, fav, items } = recList(REC.all ? 10 : 3);
  const rows = items
    .map(
      x =>
        `<div class="frow frc go" data-rec="${esc(x.r.id)}"><div class="nbd"><div class="fnm">${flag(x.r.c.split(",")[0])} ${esc(sname(x.r))}</div><div class="tm">${x.r.c
          .split(",")
          .map(c => tr(cname(c)))
          .join(" / ")} · ${x.r.k} km · ${x.r.e} m</div>${recInfo(x, fav)}</div></div>`
    )
    .join("");
  const pick =
    liked < 3
      ? `<div class="small" style="margin:8px 0 6px">${tr("Dodaj 3 ulubione ośrodki, w których byłeś. Trafią na mapę jako „Byłem”.")} (${liked}/3)</div><input id="recq" class="lin" placeholder="${tr("Szukaj ośrodka…")}" autocomplete="off" value="${esc(REC.q)}"><div id="recr" style="margin-top:6px;display:grid;gap:4px"></div>`
      : "";
  return `<div class="card" id="rec" style="margin-top:14px"><h3>${tr("Gdzie jechać dalej")}</h3><div class="sub">${tr("Kraje alpejskie, na podstawie Twoich ośrodków i ocen.")}</div>${rows ? `<div class="nlist">${rows}</div>` : ""}${items.length && (REC.all || items.length === 3) ? `<button class="btn sm" id="recmore" style="width:100%;margin-top:8px">${tr(REC.all ? "Pokaż mniej" : "Pokaż więcej")}</button>` : ""}${pick}</div>`;
}
function bindRec() {
  document.querySelectorAll("#rec [data-rec]").forEach(b => (b.onclick = () => openSheet(b.dataset.rec)));
  const more = $("recmore");
  if (more)
    more.onclick = () => {
      REC.all = !REC.all;
      renderTiers();
    };
  const inp = $("recq");
  if (!inp) return;
  const find = () => {
    REC.q = inp.value;
    const q = norm(inp.value.trim()),
      box = $("recr");
    const m =
      q.length < 2
        ? []
        : WINTER.R.filter(r => !isVis(r.id) && matchR(r, q))
            .sort((a, b) => b.k - a.k)
            .slice(0, 5);
    box.innerHTML = m
      .map(
        r =>
          `<button type="button" class="btn sm" data-id="${esc(r.id)}" style="text-align:left;justify-content:flex-start">${flag(r.c.split(",")[0])} ${esc(sname(r))}</button>`
      )
      .join("");
    box.querySelectorAll("button").forEach(
      b =>
        (b.onclick = () => {
          const id = b.dataset.id;
          if (!visits[id]) visits[id] = newEntry("v");
          else visits[id].s = "v";
          REC.q = "";
          scheduleSave();
          renderAll();
        })
    );
  };
  inp.oninput = find;
  if (REC.q) find();
}
