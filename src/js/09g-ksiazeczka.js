/* ===== Staty → Książeczka (tylko lato): korony górskie jako medaliony, pasek wszystkich szczytów według wysokości; listy szczytów w 09b ===== */
const KSK = { k: "kgp" };
const KSL = () => [
  ["kgp", "Korona Gór Polski", KGP],
  ["ktp", "Korona Tatr Polskich", KTT.filter(x => x[2] === "Polska")],
  ["ktt", "Korona Tatr", KTT],
  ["kbp", "Korona Beskidów", KBP]
];
/* szczyty korony: czy zdobyty, najwcześniejsza data wejścia i strona szlaku do otwarcia */
const ksList = L0 =>
  L0.map(([n, m, , ln]) => {
    const at = ([hub, name]) => (byIdS[hub] ? byIdS[hub].hikes.findIndex(h => hkIs(h, name) && !h.del) : -1),
      ok = ln.filter(x => crHikeDone(x[0], x[1])),
      go = ok[0] || ln.find(x => at(x) >= 0),
      V = MODE === "s" ? visits : sVisits,
      d = ok
        .flatMap(x => {
          const v = V[x[0]];
          return byIdS[x[0]].hikes.flatMap((h, i) => (hkIs(h, x[1]) && v.done[i] && v.hd && v.hd[i] ? hikeDates(v.hd[i]) : []));
        })
        .sort()[0];
    return { n, m, ok: !!ok.length, d: d || "", hub: go ? go[0] : "", hi: go ? at(go) : -1 };
  });
/* pasek: szczyty od najwyższego, wysokość w skali korony, zdobyte zielone z chorągiewką */
function ksStrip(L) {
  const W = 358,
    H = 78,
    hi = Math.max(...L.map(x => x.m)),
    lo = Math.min(...L.map(x => x.m)),
    st = W / L.length,
    w = Math.max(st * 0.8, 9);
  return `<svg class="kspas" viewBox="0 0 ${W} ${H}" aria-hidden="true">${L.map((x, i) => {
    const X = st * (i + 0.5),
      h = 14 + (46 * (x.m - lo)) / Math.max(1, hi - lo),
      y = H - 4 - h,
      r = v => v.toFixed(1);
    return `<g class="${x.ok ? "on" : ""}"><path d="M${r(X - w)} ${H - 4}L${r(X)} ${r(y)}L${r(X + w)} ${H - 4}z"/><path class="c" d="M${r(X)} ${r(y)}L${r(X + w)} ${H - 4}H${r(X + w * 0.2)}L${r(X - w * 0.05)} ${r(y + h * 0.5)}z"/>${x.ok && L.length < 40 ? `<path class="f" d="M${r(X)} ${r(y)}v-9l6 2.500-6 2.500"/>` : ""}</g>`;
  }).join("")}<path class="l" d="M0 ${H - 3}H${W}"/></svg>`;
}
function renderBook() {
  const el = $("book");
  if (!el || MODE !== "s") return;
  const A = KSL(),
    [, , L0] = A.find(x => x[0] === KSK.k),
    L = ksList(L0),
    got = L.filter(x => x.ok).length,
    v = $("v-ksiazka"),
    y = v.scrollTop,
    x0 = (el.querySelector(".rks-kinds") || {}).scrollLeft || 0;
  el.innerHTML = `<div class="rks-kinds">${A.map(([k, n]) => `<button type="button" data-ksk="${k}" aria-pressed="${k === KSK.k}">${tr(n)}</button>`).join("")}</div>
<div class="ksh"><b>${got}</b> <span>/ ${L.length} ${tr("szczytów")}</span></div>${ksStrip(L)}
<div class="ksg">${[...L.filter(x => x.ok), ...L.filter(x => !x.ok)]
    .map(
      x =>
        `<button type="button"${x.hub ? ` data-id="${esc(x.hub)}"${x.hi < 0 ? "" : ` data-hi="${x.hi}"`}` : " disabled"} class="${x.ok ? "on" : ""}">${ksMed(x.n, x.ok, x.d)}<b>${esc(x.n)}</b><small>${x.m} m${x.d ? `, ${x.d.slice(0, 4)}` : ""}</small>${x.ok ? `<span class="ksv">${tr("Zdobyte")}</span>` : ""}</button>`
    )
    .join("")}</div>`;
  el.querySelector(".rks-kinds").scrollLeft = x0;
  v.scrollTop = y;
}
$("v-ksiazka").addEventListener("click", e => {
  const k = e.target.closest("[data-ksk]");
  if (k) {
    KSK.k = k.dataset.ksk;
    return renderBook();
  }
  rkOpen(e.target.closest("[data-id]"));
});
