/* === „Gdzie jechać dalej”: podobieństwo do ośrodków, które ktoś odwiedził i dobrze ocenił (zima, kraje alpejskie) === */
/* Wzór: przewidywana ocena = 3,5 + wagi wszystkich × cechy + efekt ośrodka + Twoje wagi × cechy + podobieństwo.
   Cechy: wielkość, wysokość, udział łatwych i czarnych tras. Wagi wszystkich i efekt ośrodka liczą się
   z ocen społeczności (RATE.w), Twoje wagi i podobieństwo z Twoich ocen. Przy małej liczbie ocen wagi są
   ściągane do zera, więc na starcie decyduje podobieństwo, potem coraz bardziej dane. */
const REC = { all: false, q: "" };
const REC_CC = ["AT", "CH", "FR", "IT", "DE", "SI", "LI"];
const REC_W = { size: 0.45, elev: 0.35, place: 0.2 }; // co znaczy „podobny ośrodek”
const REC_L = { w: 20, b: 5 }; // siła ściągania do zera: wagi wszystkich, efekt ośrodka
const REC_P = [1, 0.3, 0.3, 0.15, 0.15]; // jak mocno Twoje oceny mogą ruszyć: średnią, wielkość, wysokość, łatwe, czarne
const REC_CT = { been: 0.15, share: 0.15 }; // lekki plus za kraj, w którym już byłeś (większy, im częściej)
const recAlpine = r => r.c.split(",").some(c => REC_CC.includes(c));
// własna ocena w skali 1–5: gwiazdki, potem tier, sama wizyta = umiarkowanie dobrze
function recScore(v) {
  return v.r || (v.t && { S: 5, A: 4.5, B: 4, C: 3, D: 2 }[v.t]) || 4;
}
function recSim(a, b) {
  const size = Math.exp(-((Math.log(a.k / b.k) / 0.6) ** 2)),
    elev = Math.exp(-(((a.e - b.e) / 450) ** 2)),
    cc = a.c.split(",").some(c => b.c.split(",").includes(c)),
    reg = cc && a.r === b.r;
  return { size, elev, cc, reg, s: REC_W.size * size + REC_W.elev * elev + REC_W.place * (reg ? 1 : cc ? 0.5 : 0) };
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
// im pewniejsza informacja, tym mniejszy szum: gwiazdki > tier > samo „Byłem”
const recNoise = v => (v.r ? 0.6 : v.t ? 1 : 2);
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
  const perReg = {},
    items = [];
  for (const x of L) {
    const key = x.r.c + x.r.r;
    if ((perReg[key] = (perReg[key] || 0) + 1) > 2) continue; // nie więcej niż 2 z jednego regionu
    items.push(x);
    if (items.length === n) break;
  }
  return { liked: liked.length, items };
}
// liczby, które stoją za podpowiedzią: trasy wg trudności, prognoza z Twoich ocen, oceny użytkowników
function recInfo(x) {
  const r = x.r,
    d = r.d,
    T = Array.isArray(d) ? d.reduce((a, b) => a + b, 0) : 0,
    pct = v => Math.round((v / T) * 100),
    q = (RATE.w || {})[r.id],
    mine = (3.5 + 1.5 * Math.tanh((x.score - 3.5) / 1.5)).toFixed(1), // spłaszczone do 2–5, żeby nie udawać pewności
    lines = [];
  if (T) lines.push(`🔵&nbsp;${pct(d[0] + d[1])}% · 🔴&nbsp;${pct(d[2])}% · ⚫&nbsp;${pct(d[3])}%`);
  lines.push(`${tr("Prognoza dla Ciebie")}: ★&nbsp;${mine}${q && q.n ? ` · ${tr("Użytkownicy")}: ★&nbsp;${q.a.toFixed(1)} (${q.n})` : ""}`);
  return lines.map(l => `<div class="tm">${l}</div>`).join("");
}
function recHtml() {
  if (MODE !== "w" || RO) return "";
  const { liked, items } = recList(REC.all ? 10 : 3);
  const rows = items
    .map(
      x =>
        `<div class="frow frc go" data-rec="${esc(x.r.id)}"><div class="nbd"><div class="fnm">${flag(x.r.c.split(",")[0])} ${esc(x.r.n)}</div><div class="tm">${x.r.k} km · ${x.r.e} m</div>${recInfo(x)}</div></div>`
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
          `<button type="button" class="btn sm" data-id="${esc(r.id)}" style="text-align:left;justify-content:flex-start">${flag(r.c.split(",")[0])} ${esc(r.n)}</button>`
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
