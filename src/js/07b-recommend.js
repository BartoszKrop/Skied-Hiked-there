/* === „Gdzie jechać dalej”: podobieństwo do ośrodków, które ktoś odwiedził i dobrze ocenił (zima, kraje alpejskie) === */
/* Wagi ustawione ręcznie; po zebraniu ocen można je zastąpić wyuczonymi (model statystyczny). */
const REC = { all: false, q: "" };
const REC_CC = ["AT", "CH", "FR", "IT", "DE", "SI", "LI"];
const REC_W = { size: 0.45, elev: 0.35, place: 0.2 };
const recAlpine = r => r.c.split(",").some(c => REC_CC.includes(c));
// jak bardzo ktoś lubi odwiedzony ośrodek: gwiazdki, potem tier, sama wizyta = umiarkowanie
function recLike(v) {
  if (v.r) return [0, 0, 0, 0.5, 1.3, 2][v.r];
  if (v.t) return { S: 2, A: 1.3, B: 0.7, C: 0, D: 0 }[v.t];
  return 0.8;
}
function recSim(a, b) {
  const size = Math.exp(-((Math.log(a.k / b.k) / 0.6) ** 2)),
    elev = Math.exp(-(((a.e - b.e) / 450) ** 2)),
    cc = a.c.split(",").some(c => b.c.split(",").includes(c)),
    reg = cc && a.r === b.r;
  return { size, elev, cc, reg, s: REC_W.size * size + REC_W.elev * elev + REC_W.place * (reg ? 1 : cc ? 0.5 : 0) };
}
function recList(n) {
  const seen = WINTER.R.filter(r => wVisits[r.id] && wVisits[r.id].s === "v"),
    liked = seen.map(r => ({ r, w: recLike(wVisits[r.id]) })).filter(x => x.w > 0),
    bad = seen.filter(r => (wVisits[r.id].r && wVisits[r.id].r <= 2) || wVisits[r.id].t === "D");
  if (!liked.length) return { liked: 0, items: [] };
  const L = WINTER.R.filter(r => recAlpine(r) && !wVisits[r.id])
    .map(r => {
      const top = liked
          .map(x => ({ x, m: recSim(r, x.r) }))
          .sort((a, b) => b.x.w * b.m.s - a.x.w * a.m.s)
          .slice(0, 3),
        q = (RATE.w || {})[r.id];
      let score = top.reduce((t, y) => t + y.x.w * y.m.s, 0) / top.reduce((t, y) => t + y.x.w, 0);
      if (q && q.n) score += ((q.n * q.a + 5 * 3.5) / (q.n + 5) - 3.5) * 0.08; // ocena społeczności, ostrożnie przy małej liczbie
      if (bad.length) score -= 0.1 * Math.max(...bad.map(b => recSim(r, b).s));
      return { r, score, like: top[0].x.r, m: top[0].m };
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
  return `<div class="card" id="rec" style="margin-bottom:14px"><h3>${tr("Gdzie jechać dalej")}</h3><div class="sub">${tr("Kraje alpejskie, na podstawie Twoich ośrodków i ocen.")}</div>${rows ? `<div class="nlist">${rows}</div>` : ""}${items.length && (REC.all || items.length === 3) ? `<button class="btn sm" id="recmore" style="width:100%;margin-top:8px">${tr(REC.all ? "Pokaż mniej" : "Pokaż więcej")}</button>` : ""}${pick}</div>`;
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
