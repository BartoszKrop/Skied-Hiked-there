/* ---------- „Zobacz trasę” na głównej mapie (telefon, lato) ----------
   Okno trasy jest przezroczyste, a linia i numery leżą na tej samej mapie 3D, którą widać na co dzień: nic nie wczytuje się drugi raz.
   Film „Przejdź trasę” na płasko, „Jestem na trasie”, edytor i komputer mają dalej własną mapę (rtMap). */
let RVKEEP = false, // ta sama trasa przerysowana (zapis, film): powrót zostaje
  RV = null, // trasa pokazywana na głównej mapie: { r, p, sig }
  RVRET = null; // strona, z której otwarto trasę: wraca po zamknięciu
const rvCan = () => !!ML && MODE === "s" && !document.body.classList.contains("wide");
/* true = trasa stoi na głównej mapie (rtView nie tworzy własnej) */
function rvOpen(r, p) {
  const box = $("rtmap"),
    ov = $("acctov"),
    old = RV && RV.sig;
  if (!box || !rvCan() || !byId[r.id]) return false;
  const my = (RV = { r, p: p.slice(), sig: r.id + "|" + p.join(";") });
  if (curId && !LOW) RVRET = { id: curId, i: TRV && TRV.id === curId ? TRV.i : null, y: $("sheet").scrollTop, t: show._t };
  else if (show._t !== "mapa") RVRET = { id: "", t: show._t };
  else if (!RVKEEP) RVRET = null;
  RVKEEP = true;
  FLYN++;
  if (curId) closeSheet();
  if (show._t !== "mapa") show("mapa");
  navMark("mapa");
  box.closest(".rtv").classList.add("rvm");
  focusUI();
  trDraw();
  if (old !== my.sig) rvFitSoon(my);
  const eye = new MutationObserver(() => {
    if (box.isConnected && ov.style.display !== "none" && !ov.classList.contains("out")) return;
    eye.disconnect();
    if (RV === my) rvEnd();
  });
  eye.observe(ov, { childList: true, attributes: true, attributeFilter: ["style", "class"] });
  return true;
}
/* panel rośnie, gdy policzą się kilometry i profil: kadr dopiero po tym, najpóźniej po 0,8 s */
async function rvFitSoon(my) {
  for (let i = 0; i < 16 && RV === my && !document.querySelector("#rtsh .rtest .rtday"); i++) await new Promise(k => setTimeout(k, 50));
  if (RV === my) rvFit(my);
}
/* cała trasa w kadrze nad panelem */
function rvFit(my) {
  const B = new maplibregl.LngLatBounds(),
    sh = $("rtsh");
  my.p.forEach(k => {
    const x = rtFind(my.r, k);
    if (x && x.ll) B.extend(x.ll);
  });
  if (B.isEmpty()) return;
  ML.resize();
  const top = 80,
    low = sh ? sh.offsetHeight : 230,
    m = B.getCenter(),
    dy = (B.getNorth() - B.getSouth()) * (m3mAuto() && m3mCan() ? 0.3 : 0.5), // pochylona mapa skraca odległości w górę ekranu
    F = new maplibregl.LngLatBounds([B.getWest(), m.lat - dy], [B.getEast(), m.lat + dy]),
    c = ML.cameraForBounds(F, { padding: { top: top + 30, bottom: low + 30, left: 50, right: 50 }, maxZoom: 13.5 });
  /* środek trasy w połowie mapy widocznej między nazwą a panelem */
  if (c) flyRun({ center: m, zoom: c.zoom }, [0, (top - low) / 2], trDraw);
}
/* zamknięcie: linia znika, a gdy nic innego się nie otworzyło, wraca strona, z której przyszedłem */
function rvEnd() {
  RV = null;
  if (ML && ML.rtAt) ML.rtAt.remove();
  focusUI();
  trDraw();
  const q = RVRET,
    ov = $("acctov"),
    open = ov.style.display !== "none" && !ov.classList.contains("out");
  if (open) return;
  RVKEEP = false;
  RVRET = null;
  if (!q) return;
  if (curId || TR || (q.id && !byId[q.id])) return;
  if (q.t && q.t !== "mapa") show(q.t);
  if (q.t && q.t !== "mapa") navMark(navOf(q.t));
  if (!q.id) return;
  openSheet(q.id);
  if (q.i !== null) trvOpen(q.id, q.i);
  $("sheet").scrollTop = q.y;
}
/* film i nawigacja potrzebują własnej mapy: okno przestaje być przezroczyste */
async function rvOwn(r, t) {
  const box = $("rtmap");
  if (!box || box.rtMl) return;
  const c = box.closest(".rtv");
  if (c) c.classList.remove("rvm");
  if (RV) {
    RV = null;
    focusUI();
    trDraw();
  }
  await rtMap(
    r,
    () => t.p,
    () => {}
  );
  for (let i = 0; i < 60 && box.isConnected && box.rtMl && !box.rtMl.isStyleLoaded(); i++) await new Promise(k => setTimeout(k, 100)); // film dokłada warstwy
}
