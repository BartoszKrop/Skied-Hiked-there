/* === „Gdzie jechać dalej” (tier lista): miejsca podobne do tych, które ktoś najwyżej ocenił ===
   Podobieństwo z „Podobnych ośrodków / miejsc” (tools/narty/podobne.py, tools/podobne.py → window.PODOB_URL).
   Każdy ulubiony dokłada punkty swoim najbliższym sąsiadom: tym więcej, im wyższa ocena i bliższy sąsiad.
   Liczy się najmocniejsze trafienie, reszta tylko pomaga, więc dwa różne gusty się nie uśredniają. */
const REC = { all: false, q: "" };
const REC_REST = 0.35; // waga kolejnych ulubionych poza najmocniejszym
// własna ocena w skali 1–5: tier, potem gwiazdki, sama wizyta = umiarkowanie dobrze
function recScore(v) {
  return (v.t && { S: 5, A: 4.5, B: 4, C: 3, D: 2 }[v.t]) || v.r || 4;
}
// kandydaci z list sąsiadów: fav = [{ key, w, from }], near(key) = klucze od najbliższego
function recRank(fav, near, skip) {
  const C = new Map();
  fav.forEach(f =>
    near(f.key).forEach((key, n, L) => {
      if (skip(key)) return;
      const c = C.get(key) || C.set(key, { key, best: 0, sum: 0 }).get(key),
        p = f.w * (1 - n / (L.length + 2));
      c.sum += p;
      if (p > c.best) ((c.best = p), (c.from = f.from));
    })
  );
  return [...C.values()].map(c => ((c.score = c.best + REC_REST * (c.sum - c.best)), c));
}
// po jednej propozycji od każdego ulubionego, potem druga runda: lista nie jest z samych „takich samych”
function recMix(L) {
  const seen = new Map();
  L.sort((a, b) => b.score - a.score).forEach(x => {
    x.turn = seen.get(x.from) || 0;
    seen.set(x.from, x.turn + 1);
  });
  return L.sort((a, b) => a.turn - b.turn || b.score - a.score);
}
// zima: ośrodki; ulubione = odwiedzone z oceną powyżej 3,5
function recList(n) {
  const liked = WINTER.R.filter(r => wVisits[r.id] && wVisits[r.id].s === "v" && recScore(wVisits[r.id]) > 3.5),
    fav = liked.map(r => ({ key: r.id, w: recScore(wVisits[r.id]) - 3, from: r })),
    byW = {};
  WINTER.R.forEach(r => (byW[r.id] = r));
  const items = recMix(
    recRank(
      fav,
      id => SIM[id] || [],
      id => wVisits[id] || !byW[id]
    ).map(c => {
      const q = (RATE.w || {})[c.key];
      return { r: byW[c.key], from: c.from, score: c.score + (q && q.n ? (0.3 * q.n * (q.a - 3.5)) / (q.n + 2) : 0) };
    })
  ).slice(0, n);
  return { liked: liked.length, items };
}
// lato: cele; ulubione = przebyte z oceną (tier lub gwiazdki) powyżej 3,5, nieocenione liczą się jak 4
function recHikes(n) {
  const fav = [];
  R.forEach(r => {
    const v = visits[r.id];
    if (!v || !v.done) return;
    (r.hikes || []).forEach((h, i) => {
      if (h.del || !v.done[i] || (v.nh && v.nh[i])) return;
      const s = recScore({ t: v.ht && v.ht[i], r: v.hr && v.hr[i] });
      if (s > 3.5) fav.push({ key: r.id + "|" + i, w: s - 3, from: h });
    });
  });
  const at = key => {
    const [id, k] = key.split("|");
    return { r: byId[id], h: byId[id] && byId[id].hikes[+k], k: +k };
  };
  return recMix(
    recRank(
      fav,
      key => (SIM[key] || []).map(x => x[0] + "|" + x[1]),
      key => {
        const x = at(key);
        return !x.h || x.h.del || hkState(x.r.id, x.k) === "v";
      }
    )
  )
    .slice(0, n)
    .map(c => ({ ...at(c.key), from: c.from }));
}
/* powód jednym zdaniem: ulubiony, od którego przyszła propozycja, i jedna cecha, która ją odróżnia (wysokość, wielkość, region, czarne) */
function recWhy(r, s) {
  const black = x => (Array.isArray(x.d) ? x.d[3] / (x.d.reduce((a, b) => a + b, 0) || 1) : null),
    X = s.n;
  if (r.e && s.e && Math.abs(r.e - s.e) >= 250) return `Jak ${X}, tylko ${r.e > s.e ? "wyżej" : "niżej"}: do ${r.e} m`;
  if (r.k && s.k && (r.k > s.k * 1.3 || r.k < s.k * 0.75)) return `Jak ${X}, tylko ${r.k > s.k ? "większy" : "mniejszy"}: ${r.k} km tras`;
  if (r.r === s.r && r.c === s.c) return `Jak ${X}, z tego samego regionu`;
  if (black(r) != null && black(s) != null && black(r) - black(s) >= 0.06) return `Jak ${X}, ale z większą liczbą czarnych tras`;
  return `Podobny do ${X}`;
}
// pod nazwą: powód, pasek tras wg trudności (jak na karcie ośrodka) i ocena użytkowników
function recInfo(x) {
  const r = x.r,
    d = r.d,
    T = Array.isArray(d) ? d.reduce((a, b) => a + b, 0) : 0,
    q = (RATE.w || {})[r.id],
    why = recWhy(r, x.from);
  return `${why ? `<div class="tm rcw">${esc(why)}</div>` : ""}${T ? `<span class="dbar">${d.map((n, k) => (n ? `<i class="sb${k}" style="flex:${n}"></i>` : "")).join("")}</span>` : ""}${q && q.n ? `<div class="tm">${tr("Użytkownicy")}: ★&nbsp;${q.a.toFixed(1)} (${q.n})</div>` : ""}`;
}
function recHtml() {
  if (RO) return "";
  if (!SIM) {
    if (!REC.wait) ((REC.wait = true), simLoad(renderTiers));
    return "";
  }
  const W = MODE === "w",
    n = REC.all ? 10 : 3;
  let liked = 3,
    rows;
  if (W) {
    const L = recList(n);
    liked = L.liked;
    rows = L.items.map(
      x =>
        `<div class="frow frc go" data-rec="${esc(x.r.id)}"><div class="nbd"><div class="fnm">${flag(x.r.c.split(",")[0])} ${esc(sname(x.r))}</div><div class="tm">${x.r.c
          .split(",")
          .map(c => tr(cname(c)))
          .join(" / ")} · ${x.r.k} km · ${x.r.e} m</div>${recInfo(x)}</div></div>`
    );
  } else
    rows = recHikes(n).map(
      x =>
        `<div class="frow frc go" data-rec="${esc(x.r.id)}" data-k="${x.k}"><div class="nbd"><div class="fnm">${flag(x.r.c.split(",")[0])} ${esc(hkShort(x.h))}</div><div class="tm">${esc(x.r.n.replace(/\s*\([^)]*\)/g, ""))}</div><div class="tm rcw">${esc(`${tr("Podobne do")}: ${hkShort(x.from)}`)}</div></div></div>`
    );
  if (!W && !rows.length) return "";
  const pick =
    liked < 3
      ? `<div class="small" style="margin:8px 0 6px">${tr("Dodaj 3 ulubione ośrodki, w których byłeś. Trafią na mapę jako „Byłem”.")} (${liked}/3)</div><input id="recq" class="lin" placeholder="${tr("Szukaj ośrodka…")}" autocomplete="off" value="${esc(REC.q)}"><div id="recr" style="margin-top:6px;display:grid;gap:4px"></div>`
      : "";
  return `<div class="card" id="rec" style="margin-top:14px"><h3>${tr("Gdzie jechać dalej")}</h3><div class="sub">${tr(W ? "Na podstawie Twoich ośrodków i ocen." : "Na podstawie Twoich celów i ocen.")}</div>${rows.length ? `<div class="nlist">${rows.join("")}</div>` : ""}${rows.length && (REC.all || rows.length === 3) ? `<button class="btn sm" id="recmore" style="width:100%;margin-top:8px">${tr(REC.all ? "Pokaż mniej" : "Pokaż więcej")}</button>` : ""}${pick}</div>`;
}
function bindRec() {
  document.querySelectorAll("#rec [data-rec]").forEach(
    b =>
      (b.onclick = () => {
        openSheet(b.dataset.rec);
        if (b.dataset.k) trvOpen(b.dataset.rec, +b.dataset.k);
      })
  );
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
