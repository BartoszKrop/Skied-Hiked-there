/* ---------- miernik płynności (tylko admin, Ustawienia → Mapa) ----------
   Mierzy odstępy między klatkami od dotknięcia ekranu, aż wszystko stanie, i zapisuje jeden wiersz na gest: co to było, typowa i najgorsza klatka.
   „Kopiuj” daje raport z opisem telefonu. Nic nie jest wysyłane; po wyłączeniu nie działa żaden licznik. */
const FPS_KEY = "sht_fps",
  FPS = { on: false, log: [], seg: null, last: 0, raf: 0 };
const fpsWants = () => {
  try {
    return localStorage.getItem(FPS_KEY) === "1";
  } catch (e) {
    return false;
  }
};
function fpsNow() {
  return { z: ML ? ML.getZoom() : 0, d3: !!m3m.on, id: curId, t: show._t, det: !!mlDet.on };
}
function fpsTick(now) {
  if (!FPS.on) return;
  FPS.raf = requestAnimationFrame(fpsTick);
  const s = FPS.seg,
    d = now - FPS.last,
    mv = !!(ML && ML.isMoving());
  FPS.last = now;
  if (mv && !s) return fpsStart();
  if (!s) return;
  if (d < 3000) s.g.push(d); // dłuższa przerwa = uśpiona karta przeglądarki
  if (mv) s.map = true;
  if (mv || s.down) s.end = now;
  if (now - s.end > 900) fpsDone();
}
function fpsStart() {
  if (!FPS.on) return;
  if (!FPS.seg) FPS.seg = { g: [], a: fpsNow(), map: false, down: false };
  FPS.seg.end = performance.now();
}
function fpsDone() {
  const s = FPS.seg,
    b = fpsNow(),
    g = s.g.sort((x, y) => x - y);
  FPS.seg = null;
  if (g.length < 5) return;
  const a = s.a,
    what = s.map
      ? `mapa ${a.z.toFixed(1)}${Math.abs(a.z - b.z) > 0.1 ? "→" + b.z.toFixed(1) : ""}${b.d3 ? " 3D" : ""}${a.d3 !== b.d3 ? " (zmiana 2D/3D)" : ""}${a.det !== b.det ? " (zmiana stylu)" : ""}`
      : a.id !== b.id
        ? b.id
          ? "karta: otwarcie"
          : "karta: zamknięcie"
        : a.t !== b.t
          ? "ekran: " + b.t
          : "dotyk: " + (b.id ? "karta" : b.t || "mapa");
  FPS.log.push({ what, typ: g[g.length >> 1], max: g[g.length - 1], zle: g.filter(x => x > 50).length, n: g.length });
  FPS.log = FPS.log.slice(-60);
  fpsDraw();
}
const fpsRow = r => `${r.what}: ${Math.round(1000 / r.typ)} kl./s, najgorsza ${Math.round(r.max)} ms, powyżej 50 ms: ${r.zle} z ${r.n}`;
function fpsDraw() {
  const el = $("fpsbox");
  if (!el) return;
  const L = FPS.log.slice(-2);
  el.firstChild.innerHTML = L.length
    ? L.map(r => `<div${r.max > 100 ? ' class="zle"' : ""}>${esc(fpsRow(r))}</div>`).join("")
    : "Miernik działa. Poruszaj mapą.";
}
function fpsText() {
  const n = navigator;
  return [
    `Mountained ${APPV}, ${new Date().toLocaleString("pl-PL")}`,
    `${n.userAgent}`,
    `ekran ${innerWidth}×${innerHeight}, gęstość ${devicePixelRatio}, ostrość mapy ${ML ? ML.getPixelRatio().toFixed(2) : "-"}, lżejsza mapa ${liteLevel()}${liteSoft.on ? " (ostrość 1,4)" : ""}, ${MODE === "w" ? "zima" : "lato"}`,
    ...FPS.log.map(fpsRow)
  ].join("\n");
}
function fpsSet(on) {
  try {
    on ? localStorage.setItem(FPS_KEY, "1") : localStorage.removeItem(FPS_KEY);
  } catch (e) {}
  if (on === FPS.on) return;
  FPS.on = on;
  if (!on) {
    cancelAnimationFrame(FPS.raf);
    FPS.seg = null;
    return void ($("fpsbox") && $("fpsbox").remove());
  }
  const el = document.createElement("div");
  el.id = "fpsbox";
  el.innerHTML = `<div></div><button type="button">Kopiuj</button><button type="button">Wyłącz</button>`;
  const [, c, x] = el.children;
  c.onclick = () =>
    navigator.clipboard.writeText(fpsText()).then(
      () => toast("Skopiowano raport"),
      () => prompt("Raport:", fpsText())
    );
  x.onclick = () => fpsSet(false);
  document.body.append(el);
  fpsDraw();
  FPS.last = performance.now();
  FPS.raf = requestAnimationFrame(fpsTick);
}
addEventListener("pointerdown", e => FPS.on && !e.target.closest("#fpsbox") && (fpsStart(), (FPS.seg.down = true)), { capture: true, passive: true });
["pointerup", "pointercancel"].forEach(k =>
  addEventListener(k, () => FPS.seg && ((FPS.seg.down = false), (FPS.seg.end = performance.now())), { capture: true, passive: true })
);
addEventListener("load", () => setTimeout(() => fpsWants() && fpsSet(true), 1500));
