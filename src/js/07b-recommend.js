/* === „Gdzie jechać dalej”: podobieństwo do ośrodków, które ktoś odwiedził i dobrze ocenił (zima, kraje alpejskie) === */
/* Wzór: przewidywana ocena = 3,5 + wagi × cechy ośrodka + dopasowanie do gustu + efekt ośrodka.
   Wagi i efekt liczą się z ocen społeczności (RATE.w), gust z własnych ocen. Przy małej liczbie ocen
   wszystko jest ściągane do zera, więc na starcie decyduje podobieństwo (REC_W), potem coraz bardziej dane. */
const REC = { all: false, q: "" };
const REC_CC = ["AT", "CH", "FR", "IT", "DE", "SI", "LI"];
const REC_W = { size: 0.45, elev: 0.35, place: 0.2 }; // co znaczy „podobny ośrodek”
const REC_L = { w: 20, b: 5, u: 1 }; // siła ściągania do zera: wagi, efekt ośrodka, gust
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
// wagi cech (wielkość, wysokość) wyuczone na średnich ocenach społeczności; zwraca bazową ocenę ośrodka
function recBase() {
  const R = RATE.w || {},
    feat = r => [1, Math.log((r.k || 50) / 50), ((r.e || 2000) - 2000) / 500],
    A = [0, 1, 2].map(i => [0, 1, 2].map(j => (i === j ? REC_L.w : 0))),
    y = [0, 0, 0];
  WINTER.R.forEach(r => {
    const q = R[r.id];
    if (!q || !q.n) return;
    const x = feat(r),
      n = Math.min(q.n, 20);
    x.forEach((xi, i) => {
      y[i] += n * xi * (q.a - 3.5);
      x.forEach((xj, j) => (A[i][j] += n * xi * xj));
    });
  });
  const w = recSolve(A, y);
  return r => {
    const q = R[r.id],
      base = 3.5 + feat(r).reduce((t, x, i) => t + x * w[i], 0);
    return q && q.n ? base + (q.n / (q.n + REC_L.b)) * (q.a - base) : base; // efekt ośrodka
  };
}
function recList(n) {
  const seen = WINTER.R.filter(r => wVisits[r.id] && wVisits[r.id].s === "v"),
    liked = seen.filter(r => recScore(wVisits[r.id]) > 3.5);
  if (!liked.length) return { liked: 0, items: [] };
  const base = recBase(),
    // gust: regresja grzbietowa na własnych odchyłkach, z podobieństwem ośrodków jako jądrem
    taste = recSolve(
      seen.map((a, i) => seen.map((b, j) => recSim(a, b).s + (i === j ? REC_L.u : 0))),
      seen.map(r => recScore(wVisits[r.id]) - base(r))
    );
  const L = WINTER.R.filter(r => recAlpine(r) && !wVisits[r.id])
    .map(r => {
      const sims = seen.map(s => recSim(r, s)),
        score = base(r) + sims.reduce((t, m, i) => t + m.s * taste[i], 0);
      let k = -1;
      seen.forEach((s, i) => {
        if (liked.includes(s) && (k < 0 || sims[i].s > sims[k].s)) k = i;
      });
      return { r, score, like: seen[k], m: sims[k] };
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
function recWhy(x) {
  const p = [];
  if (x.m.size > 0.7) p.push(tr("podobna wielkość"));
  if (x.m.elev > 0.7) p.push(tr("podobna wysokość"));
  if (x.m.reg) p.push(tr("ten sam region"));
  else if (x.m.cc) p.push(tr("ten sam kraj"));
  return `${tr("Podobny do")}: ${esc(x.like.n)}${p.length ? " · " + p.join(", ") : ""}`;
}
function recHtml() {
  if (MODE !== "w" || RO) return "";
  const { liked, items } = recList(REC.all ? 10 : 3);
  const rows = items
    .map(
      x =>
        `<div class="frow frc go" data-rec="${esc(x.r.id)}"><div class="nbd"><div class="fnm">${flag(x.r.c.split(",")[0])} ${esc(x.r.n)}</div><div class="tm">${x.r.k} km · ${x.r.e} m</div><div class="tm">${recWhy(x)}</div></div></div>`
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
