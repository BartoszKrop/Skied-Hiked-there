/* ===== „Wędrówki” na karcie miejsca i na stronie punktu: odbyte wyjścia z nagrań i dni wpisane ręcznie. Punkt po drodze liczy się tak samo jak cel (docs/nagrywanie.md) =====
   Lista jest z opisów nagrań (m.sum.k = punkty z czasem, m.sum.s = kształt), więc karta nie wczytuje śladów */
const WDS = { L: null, at: 0, sig: "" };
/* skrót nagrania do list: { m, n, sec, up, walk, rest, k: [[klucz, sekunda, przerwa]], s: kształt w polu 64 } */
function wdSum(m, o) {
  const { V, S } = wdPlan(m, o),
    X = V.map(v => v.ll[0] * Math.cos((V[0].ll[1] * Math.PI) / 180)),
    Y = V.map(v => -v.ll[1]),
    min = L => L.reduce((a, b) => Math.min(a, b)),
    max = L => L.reduce((a, b) => Math.max(a, b)),
    [x0, x1, y0, y1] = [min(X), max(X), min(Y), max(Y)],
    k = 52 / Math.max(x1 - x0, y1 - y0, 1e-5),
    n = Math.max(1, Math.ceil(V.length / 60)),
    r1 = v => Math.round(v * 10) / 10;
  return {
    m: Math.round(o.m + o.gapM),
    n: S.filter(s => s.h).length,
    sec: Math.round(o.sec),
    up: o.E ? Math.round(o.up / 10) * 10 : null,
    hi: o.E ? Math.round(max(V.map(v => v.e))) : 0,
    ...wdTimes(o),
    k: S.filter(s => s.h).map(s => [s.h.k, Math.round(s.t), s.b ? Math.round(s.b.b - s.b.a) : 0]),
    s: V.map((_, i) => i)
      .filter(i => !(i % n) || i === V.length - 1)
      .flatMap(i => [r1(32 + (X[i] - (x0 + x1) / 2) * k), r1(32 + (Y[i] - (y0 + y1) / 2) * k)])
  };
}
/* zapisane wędrówki od najnowszej; starsze nagrania bez skrótu są przeliczane po kolei w tle */
async function wdLoad(force) {
  if (RO || (!force && Date.now() - WDS.at < 3000)) return;
  WDS.at = Date.now();
  const L = (await nrList().catch(() => [])).filter(m => m.mode === "s" && m.st === "ok"),
    sig = JSON.stringify(L.map(m => [m.id, m.name, m.sum && m.sum.k]));
  WDS.L = L;
  if (sig !== WDS.sig) ((WDS.sig = sig), wdPaint());
  const old = L.find(m => !(m.sum && m.sum.k && m.sum.hi != null) && !WDS.bad.has(m.id));
  if (!old || WDS.busy) return;
  WDS.busy = true;
  try {
    const o = await nrCalc(old);
    if (!o || o.miss) throw 0;
    old.name = nrTitle(old, o);
    old.sum = wdSum(old, o);
    await nrMeta(old);
  } catch (e) {
    WDS.bad.add(old.id); // bez zasięgu: spróbuje przy następnym uruchomieniu
  }
  WDS.busy = false;
  wdLoad(true);
}
WDS.bad = new Set();
/* ten sam punkt bywa w dwóch miejscach pod innym kluczem */
const wdIs = (k, r, i) => {
    if (k === r.id + "|" + i) return true;
    const [id, j] = k.split("|"),
      a = byIdS[id] && byIdS[id].hikes[+j],
      b = r.hikes[i];
    return !!(a && b && a.ll && b.ll && rnM(a.ll, b.ll) < 300 && norm(hkShort(a)) === norm(hkShort(b)));
  },
  wdIn = (m, r) => ((m.sum && m.sum.k) || []).some(([k]) => k.startsWith(r.id + "|") || r.hikes.some((h, i) => !h.del && wdIs(k, r, i))),
  wdDay = m => nrDay0(m);
/* dni wpisane ręcznie, bez nagrania: [{ day, I: [cele] }] od najnowszego */
function wdHand(r, seen) {
  const hd = ((sVisits[r.id] || {}).done && sVisits[r.id].hd) || {},
    D = new Map();
  Object.keys(hd).forEach(i => {
    if (!r.hikes[i] || r.hikes[i].del || !sVisits[r.id].done[i]) return;
    hikeDates(hd[i]).forEach(d => d.length === 10 && !seen.has(d) && (D.get(d) || D.set(d, []).get(d)).push(+i));
  });
  return [...D].map(([day, I]) => ({ day, I })).sort((a, b) => b.day.localeCompare(a.day));
}
const wdDate = d => new Date(d + "T12:00").toLocaleDateString(LOC(), { day: "numeric", month: "long", year: "numeric" }),
  wdPic = m => {
    const s = (m.sum && m.sum.s) || [];
    if (s.length < 4) return `<span class="wdpic">${IC.boot}</span>`;
    let d = "";
    for (let i = 0; i < s.length; i += 2) d += (i ? "L" : "M") + s[i] + " " + s[i + 1];
    return `<span class="wdpic"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="${d}"/><circle cx="${s[0]}" cy="${s[1]}" r="3.6"/></svg></span>`;
  };
/* jedna wędrówka; i = strona punktu: kiedy się tu było i jak długo, bez i = którędy szła */
function wdCard(m, r, i) {
  const s = m.sum || {},
    K = s.k || [],
    here = i == null ? null : K.find(([k]) => wdIs(k, r, i)),
    names = K.map(([k]) => nrName(k)).filter(Boolean),
    low = here
      ? `${IC.pin}${tr("tu o")} ${skdHm(m.t0 / 1000 + here[1])}${here[2] ? `, ${tr("przerwa")} ${nrMin(Math.round(here[2] / 60))}` : ""}`
      : names.length > 1
        ? `${IC.pin}${esc(names.join(", "))}`
        : "";
  return `<button type="button" class="wdc" data-wdo="${m.id}"${here ? ` data-wdk="${esc(here[0])}"` : ""}>${wdPic(m)}<span><b>${esc(m.name || tr("Wędrówka"))}</b><small>${esc(wdDate(wdDay(m)))}</small><small>${[s.m && nrKm(s.m) + " km", s.up && "↑ " + s.up + " m", s.sec && nrMin(Math.round(s.sec / 60))].filter(Boolean).join(", ")}</small>${low ? `<small class="wdl"><span>${low}</span></small>` : ""}</span><i>›</i></button>`;
}
/* dzień bez nagrania: data i punkty z tego dnia, każdy otwiera swoją stronę */
const wdRow = (q, r, i) => {
  const I = q.I.filter(k => k !== i);
  return `<div class="wdh">${IC.cal}<span><b>${esc(wdDate(q.day))}</b>${I.length ? `<small>${i == null ? "" : tr("tego dnia też") + ": "}${I.map(k => `<button type="button" data-wdg="${k}">${esc(hkShort(r.hikes[k]))}</button>`).join(", ")}</small>` : ""}</span></div>`;
};
const wdOf = r => (WDS.L || []).filter(m => wdIn(m, r)),
  wdSeen = L => new Set(L.map(wdDay)),
  wdCnt = r => {
    const L = wdOf(r);
    return L.length + wdHand(r, wdSeen(L)).length;
  };
/* zakładka „Wędrówki” na karcie miejsca */
function wdPanel(r) {
  const L = wdOf(r),
    H = wdHand(r, wdSeen(L)),
    sum = f => L.reduce((a, m) => a + ((m.sum && m.sum[f]) || 0), 0),
    go = NR_ON && !NR.on ? `<button type="button" class="btn${L.length ? "" : " pri"} wdnew">${IC.boot}${tr("Nagraj wędrówkę")}</button>` : "";
  if (!L.length && !H.length) return `<div class="wdno">${IC.boot}<b>${tr("Tu pojawią się Twoje wędrówki")}</b>${go}</div>`;
  return `${
    L.length
      ? `<div class="rtnum wdn"><span><b>${L.length}</b><small>${tr(plur(L.length, "wędrówka", "wędrówki", "wędrówek"))}</small></span><span><b>${nrKm(sum("m"))}</b><small>km</small></span><span><b>${sum("up").toLocaleString(LOC())}</b><small>${tr("m w górę")}</small></span></div>${L.map(m => wdCard(m, r)).join("")}`
      : ""
  }${H.length ? `${L.length ? `<div class="small cap rtcap">${tr("Bez nagrania")}</div>` : ""}${H.map(q => wdRow(q, r)).join("")}` : ""}${go}`;
}
/* strona punktu: każdy dzień, w którym się tu było, także przechodząc dalej */
function wdPoint(r, i) {
  const L = (WDS.L || []).filter(m => ((m.sum && m.sum.k) || []).some(([k]) => wdIs(k, r, i))),
    H = wdHand(r, wdSeen(L)).filter(q => q.I.includes(i) && (L.length || q.I.length > 1));
  if (!L.length && !H.length) return "";
  const n = L.length + H.length,
    row = [...L.map(m => [wdDay(m), wdCard(m, r, i)]), ...H.map(q => [q.day, wdRow(q, r, i)])].sort((a, b) => b[0].localeCompare(a[0])).map(q => q[1]);
  return `<div class="sh"><b class="phoh">${tr("Twoje wędrówki")}</b><span class="small">${n}</span></div>${row.slice(0, 3).join("")}${n > 3 ? `<div class="wdall" hidden>${row.slice(3).join("")}</div><button type="button" class="btn wdmore">${tr("Pokaż wszystkie")} (${n})</button>` : ""}`;
}
/* dane doszły po narysowaniu karty: podmieniają się tylko te kawałki, przewinięcie zostaje */
function wdPaint() {
  if (!RO && MODE === "s" && viewOn("statystyki")) renderStats();
  const r = curId && MODE === "s" && !LOW && byIdS[curId],
    sh = $("sheet");
  if (!r || !sh || RO) return;
  const p = sh.querySelector("[data-wdp]"),
    l = sh.querySelector("[data-wdh]"),
    c = sh.querySelector('.hktab[data-tab="w"] em');
  if (p) ((p.innerHTML = wdPoint(r, +p.dataset.wdp)), (p.hidden = !p.innerHTML));
  if (l) l.innerHTML = wdPanel(r);
  if (sh.querySelector(".rtnew")) return renderSheet(); // „Trasy”: dopisek „Przeszedłeś”
  const n = wdCnt(r);
  if (c) c.textContent = n || "";
  else if (n && !p) renderSheet();
}
document.addEventListener("click", async e => {
  const b = e.target.closest("[data-wdo],[data-wdg],.wdnew,.wdmore");
  if (!b) return;
  if (b.dataset.wdo) {
    const m = (WDS.L || []).find(x => x.id === +b.dataset.wdo);
    if (m) wdOpen(m, null, b.dataset.wdk);
  } else if (b.dataset.wdg) trvOpen(curId, +b.dataset.wdg);
  else if (b.classList.contains("wdmore")) ((b.previousElementSibling.hidden = false), b.remove());
  else (closeSheet(), nrGo("s"));
});
