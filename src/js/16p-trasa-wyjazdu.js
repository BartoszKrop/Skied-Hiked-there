/* === trasa z aplikacji w wyjeździe (obok Mapy.com): zapisana przy celu jako it.tr = {p, n}, więc widzi ją cała ekipa === */
/* klucze punktów celu: połączenie „A – B” ma ich kilka, zwykły szlak albo szczyt jeden */
const tripRtPts = (r, h) => (isLink(h) ? h.rt : [h.on || h.n]).filter(k => rtFind(r, k));
/* { r, h } dla celu, do którego można ułożyć trasę w aplikacji (lato, kraje z RT_C), albo null */
function tripRtOk(it) {
  if (it.custom || it.m === "w") return null;
  const { r, h } = tripHike(it);
  return r && h && rtC(r) && tripRtPts(r, h).length ? { r, h } : null;
}
const tripRt = (it, r) => (it.tr && it.tr.p.length > 1 && it.tr.p.every(k => rtFind(r, k)) ? it.tr : null);
/* Mapy.com: cała ułożona trasa, a bez niej sama meta (start wybiera się tam) */
function tripMapyUrl(it) {
  if (it.custom || it.m === "w") return "";
  const { r, h } = tripHike(it),
    t = r && tripRt(it, r);
  return (t && rtUrl(r, t.p)) || (h && h.ll ? mapyTo(h.ll) : "");
}
/* wiersze w panelu celu */
function tripRtRows(it, idx) {
  const x = tripRtOk(it),
    url = tripMapyUrl(it),
    t = x && tripRt(it, x.r),
    b = (a, ic, l) => `<button type="button" class="aci" data-tr="${a}" data-ti="${idx}">${ic}<span>${l}</span></button>`;
  return `${x ? (t ? b("open", IC.foot, `${tr("Trasa w aplikacji")}: ${esc(t.n)}`) + b("pick", IC.undo, tr("Zmień trasę")) : b("pick", IC.foot, tr("Trasa w aplikacji"))) : ""}${
    url ? `<a class="aci" target="_blank" rel="noopener" href="${url}">${IC.map}<span>${tr("Trasa w Mapy.com")}</span>${IC.ne}</a>` : ""
  }`;
}
/* zapis przy celu; szukamy go od nowa, bo synchronizacja mogła w międzyczasie podmienić obiekty */
function tripRtSet(tid, it, val) {
  const t = allTrips().find(x => x.id === tid),
    z = t && t.items.find(i => i.p === it.p && i.n === it.n && i.day === it.day && !i.custom);
  if (!z) return;
  if (val) z.tr = val;
  else delete z.tr;
  tripSave();
  renderTrips();
}
/* otwiera trasę celu: moja zapisana z tymi samymi punktami, a u reszty ekipy podgląd z „Zapisz trasę”; go = od razu „Jestem na trasie” */
function tripRtOpen(t, it, go) {
  const x = tripRtOk(it),
    v = x && tripRt(it, x.r);
  if (!v) return;
  const mine = rtList(x.r.id).find(q => q.p.join(";") === v.p.join(";")),
    o = {
      map: true,
      walk: go ? { go: 1 } : undefined,
      edited: n => tripRtSet(t.id, it, { p: n.p.slice(), n: n.name })
    };
  rtView(x.r, mine ? mine.id : "", mine ? o : { ...o, draft: { p: v.p, name: v.n } });
}
/* kreator z celem już na trasie; po „Zapisz” trasa trafia do celu wyjazdu i się otwiera */
function tripRtNew(t, it) {
  const x = tripRtOk(it);
  if (!x) return;
  const v = tripRt(it, x.r),
    pts = tripRtPts(x.r, x.h);
  rtBuild(x.r, v ? v.p : pts, "", {
    dest: true,
    done: n => {
      tripRtSet(t.id, it, { p: n.p.slice(), n: n.name });
      rtView(x.r, n.id, { map: true, edited: m => tripRtSet(t.id, it, { p: m.p.slice(), n: m.name }) });
    }
  });
}
/* wybór trasy dla celu: moje zapisane z tego miejsca (najpierw te przez cel), sugerowana, nowa */
function tripRtPick(t, it) {
  const x = tripRtOk(it);
  if (!x) return;
  const { r, h } = x,
    pts = tripRtPts(r, h),
    cur = tripRt(it, r),
    has = q => pts.some(k => q.p.includes(k)),
    L = rtList(r.id)
      .filter(q => q.p.length > 1)
      .sort((a, b) => has(b) - has(a)),
    sug = isLink(h) && pts.length > 1;
  if (!cur && !L.length && !sug) return tripRtNew(t, it);
  const row = (a, ic, l) => `<button type="button" class="aci" data-a="${a}">${ic}<span>${l}</span></button>`;
  ovBox().innerHTML = `<div class="card" style="width:min(420px,94vw)"><h3>${esc(it.n)}</h3><div class="acl">${L.map((q, i) => row(i, IC.foot, `${esc(q.name)} · ${rtCnt(q.p.length)}`)).join("")}${
    sug ? row("sug", IC.foot, `${tr("Sugerowana")}: ${esc(h.n)}`) : ""
  }${row("new", IC.plus, tr(cur ? "Edytuj trasę" : "Ułóż trasę"))}${cur ? row("off", IC.trash, tr("Usuń trasę z wyjazdu")) : ""}</div><button type="button" class="btn" id="lclose" style="width:100%;margin-top:14px">Zamknij</button></div>`;
  ovCover(t);
  $("lclose").onclick = closeAccount;
  document.querySelectorAll("#acctov [data-a]").forEach(
    b =>
      (b.onclick = () => {
        const a = b.dataset.a;
        if (a === "new") return tripRtNew(t, it);
        closeAccount();
        if (a === "off") return tripRtSet(t.id, it, null);
        const v = a === "sug" ? { p: pts.slice(), n: h.n } : { p: L[+a].p.slice(), n: L[+a].name };
        tripRtSet(t.id, it, v);
        tripRtOpen(t, { ...it, tr: v });
      })
  );
}
/* dzisiejszy cel na karcie „co teraz”: ułożona trasa ma pierwszeństwo */
function tripRtToday(its) {
  const i = its.find(x => {
    const q = tripRtOk(x);
    return q && tripRt(x, q.r);
  });
  return i || its.find(x => tripRtOk(x) || tripMapyUrl(x));
}
function tripRtStage(t, its) {
  const it = tripRtToday(its);
  if (!it) return { row: "", one: "" };
  const x = tripRtOk(it),
    on = x && tripRt(it, x.r),
    url = tripMapyUrl(it),
    app = x
      ? `<button type="button" class="btn" data-st="${on && naFlag && !RO ? "rtgo" : "rtpick"}:${t.items.indexOf(it)}">${tr(on ? (naFlag && !RO ? "Jestem na trasie" : "Trasa w aplikacji") : "Trasa w aplikacji")}</button>`
      : "";
  const mapy = url ? `<a class="btn" target="_blank" rel="noopener" href="${url}">Mapy.com ${IC.ne}</a>` : "";
  /* bez trasy w aplikacji sam przycisk Mapy.com stoi obok „Miejsce” i „Dojazd”, nie w osobnym rzędzie */
  return app ? { row: `<div class="tg2">${app}${mapy}</div>`, one: "" } : { row: "", one: mapy.replace(` ${IC.ne}`, "") }; // trzy w rzędzie: bez strzałki, bo łamała napis
}
