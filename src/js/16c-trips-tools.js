/* === wyjazdy: przeciąganie, ICS, mapa, nawigacja, okładka, podział kosztów === */
function openTrip(id){ const t = allTrips().find(x => x.id === id); tripOpen = id; cmOpen.clear(); tripPrev = seenGet()[id] || 0; if (t) seenSet(id, Date.now()); renderTrips(); $("v-wyjazdy").scrollTop = 0; }
/* przeciąganie szlaków między dniami */
function bindTripDrag(box, t, rr){
  const sc = $("v-wyjazdy"); let d = null, raf = 0;
  const dayAt = (x, y) => { const el = document.elementFromPoint(x, y); return el && el.closest ? el.closest(".tday") : null; };
  const loop = () => { raf = 0; if (!d) return; const H = window.innerHeight; let dy = 0; if (d.cy < 150) dy = -Math.ceil((150 - d.cy) / 6); else if (d.cy > H - 170) dy = Math.ceil((d.cy - (H - 170)) / 6); if (dy) sc.scrollTop += Math.max(-24, Math.min(24, dy)); raf = requestAnimationFrame(loop); };
  box.querySelectorAll(".thandle").forEach(h => h.addEventListener("pointerdown", e => {
    e.preventDefault(); const row = h.closest(".tit"); d = {idx: +row.dataset.ti, row, cx: e.clientX, cy: e.clientY, over: null};
    const g = row.cloneNode(true); g.classList.add("ghost"); g.style.width = Math.min(row.offsetWidth, 420) + "px"; g.style.left = e.clientX + "px"; g.style.top = e.clientY + "px"; g.style.opacity = ".92"; document.body.append(g); d.g = g; row.style.visibility = "hidden";
    try { h.setPointerCapture(e.pointerId); } catch(_){} if (!raf) raf = requestAnimationFrame(loop);
    h.onpointermove = ev => { if (!d) return; d.cx = ev.clientX; d.cy = ev.clientY; g.style.left = d.cx + "px"; g.style.top = d.cy + "px"; const dd = dayAt(d.cx, d.cy); if (d.over && d.over !== dd) d.over.classList.remove("over"); if (dd) dd.classList.add("over"); d.over = dd; };
    const end = ev => { if (!d) return; const cur = d; d = null; h.onpointermove = null; h.onpointerup = null; h.onpointercancel = null; cur.g.remove(); cur.row.style.visibility = ""; if (cur.over) cur.over.classList.remove("over");
      if (ev.type === "pointercancel") return;
      const day = dayAt(ev.clientX, ev.clientY); if (!day) return; const nd = +day.dataset.d, it = t.items[cur.idx];
      const tg = document.elementFromPoint(ev.clientX, ev.clientY), trow = tg && tg.closest ? tg.closest(".tit") : null; let before = null;
      if (trow && +trow.dataset.ti !== cur.idx) { const rc = trow.getBoundingClientRect(), j = +trow.dataset.ti; before = ev.clientY < rc.top + rc.height / 2 ? t.items[j] : t.items[j + 1] || null; if (!(ev.clientY < rc.top + rc.height / 2)) { const nx = t.items.slice(j + 1).find(z => (z.day || 0) === nd); before = nx || null; } }
      if (before === it) { it.day = nd; tripSave(); rr(); return; } t.items.splice(cur.idx, 1); it.day = nd; if (before && t.items.includes(before)) t.items.splice(t.items.indexOf(before), 0, it); else t.items.push(it);
      tripSave(); rr(); };
    h.onpointerup = end; h.onpointercancel = end;
  }));
}
/* eksport do kalendarza (.ics) */
function tripICS(t){
  if (!t.from) { alert("Ustaw daty wyjazdu (Od), żeby wyeksportować do kalendarza."); return; }
  const esc2 = s => String(s || "").replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, ""), L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Mountained//PL", "CALSCALE:GREGORIAN"], D = tripDays(t);
  for (let d = 1; d <= D; d++) { const its = (t.items || []).filter(i => (i.day || 0) === d); if (!its.length && !(t.dn || {})[d]) continue; const iso = dayISO(t.from, d), nx = dayISO(t.from, d + 1); if (!iso) continue;
    const places = [...new Set(its.map(i => tripHike(i).r && tripHike(i).r.n).filter(Boolean))];
    const desc = its.map(i => { const x = tripHike(i); return "• " + i.n + (x.r && i.m !== "w" ? " (" + x.r.n + (x.h ? ", " + x.h.d : "") + ")" : ""); }).join("\n") + ((t.dn || {})[d] ? "\n\n" + t.dn[d] : "") + (t.note ? "\n\n" + t.note : "");
    L.push("BEGIN:VEVENT", "UID:" + t.id + "-" + d + "@hiked-there", "DTSTAMP:" + stamp, "DTSTART;VALUE=DATE:" + iso.replace(/-/g, ""), "DTEND;VALUE=DATE:" + nx.replace(/-/g, ""), "SUMMARY:" + esc2((t.name || "Wyjazd") + " · dzień " + d + (places.length ? " · " + places.join(", ") : (t.mode === "w" && t.base && byIdW[t.base] ? " · " + byIdW[t.base].n : ""))), "DESCRIPTION:" + esc2(desc), "END:VEVENT"); }
  L.push("END:VCALENDAR");
  if (L.length < 6) { alert("Nie ma jeszcze żadnych dni z szlakami do wyeksportowania."); return; }
  const blob = new Blob([L.join("\r\n")], {type: "text/calendar;charset=utf-8"}), a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = (String(t.name || "wyjazd").replace(/[^\w\-]+/g, "_") || "wyjazd") + ".ics"; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
/* mapa wyjazdu */
function tripMap(t){
  const seq = []; [...(t.items || [])].filter(i => i.day).sort((a, b) => a.day - b.day).forEach(i => { const r = tripHike(i).r; if (r && r.y != null && (!seq.length || seq[seq.length - 1].r !== r)) seq.push({r, day: i.day}); });
  const pts = seq.length ? seq : [...new Set((t.items || []).map(i => tripHike(i).r).filter(r => r && r.y != null))].map(r => ({r, day: 0}));
  if (!pts.length && t.mode === "w" && t.base && byIdW[t.base] && byIdW[t.base].y != null) pts.push({r: byIdW[t.base], day: 0});
  if (!pts.length) { alert("Dodaj szlaki do wyjazdu, żeby zobaczyć mapę."); return; }
  const la0 = pts.reduce((s, p) => s + +p.r.y, 0) / pts.length, k = Math.cos(la0 * Math.PI / 180), X = p => +p.r.x * k, Y = p => -+p.r.y;
  const xs = pts.map(X), ys = pts.map(Y), mx = Math.min(...xs), Mx = Math.max(...xs), my = Math.min(...ys), My = Math.max(...ys), w = Mx - mx, h = My - my, sc = Math.min(300 / Math.max(w, .05), 220 / Math.max(h, .05)), ox = 30 + (300 - w * sc) / 2, oy = 25 + (220 - h * sc) / 2;
  const P = p => [ox + (X(p) - mx) * sc, oy + (Y(p) - my) * sc];
  const line = pts.map(p => P(p).join(",")).join(" ");
  ovBox().innerHTML = `<div class="card" style="width:min(460px,94vw)"><h3>Mapa: ${esc(t.name || "wyjazd")}</h3><svg id="tmsvg" viewBox="0 0 360 270" style="width:100%;background:rgba(255,255,255,.04);border-radius:14px"><g id="tmland"></g>${pts.length > 1 ? `<polyline points="${line}" fill="none" stroke="#5ad1ff" stroke-width="2" stroke-dasharray="5 4"/>` : ""}${pts.map((p, i) => { const [x, y] = P(p); return `<circle cx="${x}" cy="${y}" r="11" fill="#38e0a0"/><text x="${x}" y="${y + 4}" text-anchor="middle" font-size="12" font-weight="800" fill="#07101e">${i + 1}</text><text x="${x}" y="${y - 16}" text-anchor="middle" font-size="11" fill="#dbe8ff" paint-order="stroke" stroke="#07101e" stroke-width="3">${esc(p.r.n)}</text>`; }).join("")}</svg><div class="small" style="margin-top:6px">Kolejność wg dni wyjazdu. Schematyczny widok bez mapy tła.</div><button class="btn" id="lclose" style="width:100%;margin-top:8px">Zamknij</button></div>`;
  $("lclose").onclick = closeAccount;
  const paintLand = () => { const G = GEO || LANDR, g = $("tmland"); if (!G || !g) return;
    const lo0 = (mx + (0 - ox) / sc) / k, lo1 = (mx + (360 - ox) / sc) / k, la1 = -(my + (0 - oy) / sc), la0 = -(my + (270 - oy) / sc); let d = "";
    G.forEach(rg => { let a = 1e9, b = -1e9, e = 1e9, f = -1e9; for (const p of rg) { if (p[0] < a) a = p[0]; if (p[0] > b) b = p[0]; if (p[1] < e) e = p[1]; if (p[1] > f) f = p[1]; }
      if (b < lo0 || a > lo1 || f < la0 || e > la1) return; d += "M" + rg.map(p => P({r: {x: p[0], y: p[1]}}).map(v => v.toFixed(1)).join(" ")).join("L") + "Z"; });
    if (d) g.innerHTML = `<path d="${d}" fill="rgba(255,255,255,.07)" stroke="rgba(255,255,255,.3)" stroke-width="1" stroke-linejoin="round"/>`; };
  if (GEO || LANDR) paintLand(); else loadGeo().then(paintLand);
}
/* zrobione szlaki do mojego profilu */
async function tripToProfile(t){
  const done = (t.items || []).filter(i => i.ok); if (!done.length) { alert("Najpierw odhacz ✓ szlaki, które zrobiłeś."); return; }
  if (!(await appConfirm("Oznaczyć " + done.length + " " + plur(done.length, "szlak", "szlaki", "szlaków") + " jako zrobione w Twoim profilu (lato)?"))) return;
  const dt = t.from ? new Date(t.from + "T12:00:00") : new Date(); let n = 0;
  done.forEach(i => { const r = byIdS[i.p]; if (!r) return; const idx = (r.hikes || []).findIndex(h => h.n === i.n); if (idx < 0) return;
    let v = sVisits[i.p]; if (!v) { v = sVisits[i.p] = newEntry("v"); v.stays = [{y: String(dt.getFullYear()), m: String(dt.getMonth() + 1)}]; } v.s = "v"; v.done = v.done || {}; v.hp = v.hp || {}; if (!v.done[idx]) { v.done[idx] = 1; n++; } delete v.hp[idx]; });
  syncVisits(); scheduleSave(); renderAll(); alert("Gotowe: " + n + " " + plur(n, "nowy szlak", "nowe szlaki", "nowych szlaków") + " dodano do profilu ✓");
}
function pickTripBase(t){
  let q = "";
  const draw = () => { const L = WINTER.R.filter(r => !q || norm(r.n + " " + (r.c || "")).includes(norm(q))).sort((a, b) => b.k - a.k).slice(0, 40);
    ovBox().innerHTML = `<div class="card" style="max-height:85vh;overflow:auto;width:min(560px,94vw)"><h3>Domyślny ośrodek</h3><div class="small" style="margin:-4px 0 8px">Zwykle jeździ się w jednym miejscu. Pozostałe dni i dodatkowe punkty dodasz osobno.</div><div class="fld"><input id="bq" class="lin" type="search" placeholder="Szukaj ośrodka…" value="${esc(q)}"></div>${L.map(r => `<div class="frow bpk" data-id="${esc(r.id)}" style="cursor:pointer"><span>${flag((r.c || "").split(",")[0])} <b>${esc(r.n)}</b> <span class="small">${r.k} km</span></span><span>${t.base === r.id ? "✓" : "›"}</span></div>`).join("")}<div style="display:flex;gap:8px;margin-top:10px"><button class="btn" id="bclr" style="flex:1">${t.base ? "Usuń wybór" : "Pomiń"}</button><button class="btn" id="bcl" style="flex:1">Zamknij</button></div></div>`;
    const qi = $("bq"); qi.oninput = () => { q = qi.value; const p = qi.selectionStart; draw(); const n = $("bq"); n.focus(); n.setSelectionRange(p, p); };
    document.querySelectorAll(".bpk").forEach(el => el.onclick = () => { t.base = el.dataset.id; const r = byIdW[t.base]; if (r && (!t.name || t.name === "Nowy wyjazd")) t.name = r.n; tripSave(); closeAccount(); renderTrips(); });
    $("bclr").onclick = () => { t.base = ""; tripSave(); closeAccount(); renderTrips(); }; $("bcl").onclick = closeAccount; };
  draw();
}
function parseDest(txt){
  const s = String(txt || "").trim(); if (!s) return null; let m;
  const ok = (a, b) => { a = +a; b = +b; return Math.abs(a) <= 90 && Math.abs(b) <= 180 ? {lat: a, lon: b} : null; };
  if ((m = /^\s*(-?\d{1,2}(?:\.\d+)?)\s*[,; ]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/.exec(s))) { const r = ok(m[1], m[2]); if (r) return r; }
  if (/^https?:\/\//i.test(s)) {
    let dec = s; try { dec = decodeURIComponent(s); } catch(e){}
    if ((m = /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/.exec(dec)) || (m = /@(-?\d+\.\d+),(-?\d+\.\d+)/.exec(dec)) || (m = /[?&](?:q|ll|query|destination|daddr|sll)=(-?\d+\.\d+)[, ]\s*(-?\d+\.\d+)/.exec(dec))) { const r = ok(m[1], m[2]); if (r) return r; }
    return {url: s};
  }
  return {q: s};
}
function navUrl(d, apple){
  if (d.url) return d.url;
  const dest = d.lat != null ? d.lat + "," + d.lon : d.q;
  return apple ? "https://maps.apple.com/?dirflg=d&daddr=" + encodeURIComponent(dest) : "https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=" + encodeURIComponent(dest);
}
function dayDests(t, d) {
  const seen = new Set(), out = [];
  (t.items || []).forEach(it => { if (it.day !== d || it.custom) return; const r = tripHike(it).r; if (!r || r.x == null || r.y == null || seen.has(r.id)) return; seen.add(r.id); out.push({n: t.mode === "w" ? (r.l || r.n) : r.n, sub: t.mode === "w" ? r.n : "", lat: r.y, lon: r.x}); });
  if (!out.length) { const b = t.mode === "w" && t.base ? byIdW[t.base] : null; if (b && b.x != null) out.push({n: b.l || b.n, sub: b.n, lat: b.y, lon: b.x}); }
  if (!out.length && t.dest) { const q = parseDest(t.dest); if (q) out.push({n: "Cel wyjazdu", q}); }
  return out;
}
const dnavUrl = x => navUrl(x.q || {lat: x.lat, lon: x.lon}, false);
function openDayNav(t, d) {
  const L = dayDests(t, d); if (!L.length) return;
  if (L.length === 1) { window.open(dnavUrl(L[0]), "_blank", "noopener"); return; }
  ovBox().innerHTML = `<div class="card" style="width:min(420px,94vw)"><h3>Dokąd jedziemy?</h3><div class="sub">Dzień ${d}: wybierz miejscowość, do której ma prowadzić nawigacja.</div>${L.map((x, i) => `<a class="btn pri" href="${esc(dnavUrl(x))}" target="_blank" rel="noopener" style="display:block;text-align:left;margin-bottom:8px;text-decoration:none">${IC.map} ${esc(x.n)}${x.sub ? ` <span class="small" style="opacity:.8">· ${esc(x.sub)}</span>` : ""}</a>`).join("")}<button class="btn" id="lclose" style="width:100%;margin-top:4px">Zamknij</button></div>`;
  $("lclose").onclick = closeAccount; document.querySelectorAll("#acctov a.btn").forEach(a => a.addEventListener("click", () => setTimeout(closeAccount, 50)));
}
const CGR = [["#2f9bf0", "#6c5ce7"], ["#f4a259", "#e5484d"], ["#38e0a0", "#2f9bf0"], ["#ffd27f", "#f4a259"], ["#ff7a90", "#6c5ce7"], ["#5ad1ff", "#2f6fe0"], ["#7bd88f", "#2b8a6e"], ["#9aa8c7", "#3a4a6b"]];
const CEM = ["🏔️", "⛷️", "🏂", "🥾", "🎿", "🌲", "⛰️", "🗻", "🚠", "❄️", "☀️", "🏕️", "🌄", "🧗", "🍲", "🛷"];
const myCover = t => TCOV[t.id] || (TCOV[t.id] = Object.assign({}, t.cover || {}));   // każdy ustawia okładkę dla siebie (zapis w koncie), stara wspólna t.cover to tylko punkt wyjścia
const tripCover = t => { const c = TCOV[t.id] || t.cover || {}, h = [...String(t.id || "")].reduce((a, ch) => a + ch.charCodeAt(0), 0), g = CGR[(c.c != null ? c.c : h) % CGR.length]; return {bg: "linear-gradient(135deg," + g[0] + "," + g[1] + ")", e: c.e || (t.mode === "w" ? "⛷️" : "🥾")}; };
function openTripCover(t) {
  const c = myCover(t), cv = tripCover(t);
  ovBox().innerHTML = `<div class="card" style="width:min(440px,94vw)"><h3>Okładka wyjazdu</h3><div class="sub">Kolor i ikona są tylko Twoje, każdy uczestnik ustawia własne.</div><div class="tcover" style="background:${cv.bg};cursor:default"><span class="tce">${cv.e}</span></div>
    <div class="tflab">Kolor</div><div class="cvg">${CGR.map((g, i) => `<button data-c="${i}" class="${(c.c != null ? c.c : -1) === i ? "on" : ""}" style="background:linear-gradient(135deg,${g[0]},${g[1]})" aria-label="Kolor ${i + 1}"></button>`).join("")}</div>
    <div class="tflab">Ikona</div><div class="cve">${CEM.map(e => `<button data-e="${e}" class="${c.e === e ? "on" : ""}">${e}</button>`).join("")}</div>
    <button class="btn pri" id="cvok" style="width:100%">Gotowe</button></div>`;
  const redo = () => { scheduleSave(); openTripCover(t); };
  document.querySelectorAll("#acctov .cvg button").forEach(b => b.onclick = () => { c.c = +b.dataset.c; redo(); });
  document.querySelectorAll("#acctov .cve button").forEach(b => b.onclick = () => { c.e = b.dataset.e; redo(); });
  $("cvok").onclick = () => { closeAccount(); renderTrips(); };
}
function fmtN(n) { return (Math.round(n * 100) / 100).toString().replace(".", ","); }
function splitBlock(k, ppl, chk, label, sh) {
  const am = sh && Object.keys(sh).length > 0;
  return `<div class="spblk" data-k="${k}"><div class="tflab">${label}</div><div class="seg spm" style="margin-bottom:6px"><button type="button" data-m="eq" class="${am ? "" : "on"}">Po równo</button><button type="button" data-m="am" class="${am ? "on" : ""}">Po kwotach</button></div>
  <div class="tspl speq" style="${am ? "display:none" : ""}">${ppl.map(p => `<label><input type="checkbox" class="spc" value="${esc(p)}" ${chk(p) ? "checked" : ""}> ${pn(p)}</label>`).join("")}</div>
  <div class="spam" style="${am ? "" : "display:none"}">${ppl.map(p => `<div class="frow" style="gap:8px"><span style="flex:1;min-width:0">${pn(p)}</span><input class="lin spa" data-p="${esc(p)}" inputmode="decimal" placeholder="0" value="${am && sh[p] > 0 ? esc(fmtN(sh[p])) : ""}" style="width:96px;flex:none;padding:6px 10px;min-height:0;font-size:13px;text-align:right"></div>`).join("")}<div class="small spsum" style="margin-top:4px;font-weight:600"></div></div></div>`;
}
function splitWire(root, totalOf) {
  root.querySelectorAll(".spblk").forEach(b => { if (b.dataset.w) return; b.dataset.w = "1";
    const num = i => { const v = parseFloat(String(i.value).replace(",", ".")); return v > 0 ? v : 0; };
    const sum = b._sum = () => { const tot = totalOf(b) || 0, el = b.querySelector(".spsum"); let sm = 0; b.querySelectorAll(".spa").forEach(i => { sm += num(i); }); sm = Math.round(sm * 100) / 100;
      const d = Math.round((tot - sm) * 100) / 100; el.style.color = (tot > 0 && d !== 0) ? "#e5484d" : "";
      el.textContent = tot > 0 ? "Suma: " + fmtN(sm) + " z " + fmtN(tot) + (d === 0 ? " ✓" : d > 0 ? " · brakuje " + fmtN(d) : " · za dużo " + fmtN(-d)) : "Suma: " + fmtN(sm); };
    b.querySelectorAll(".spm button").forEach(x => x.onclick = () => {
      b.querySelectorAll(".spm button").forEach(y => y.classList.toggle("on", y === x)); const am = x.dataset.m === "am";
      b.querySelector(".speq").style.display = am ? "none" : ""; b.querySelector(".spam").style.display = am ? "" : "none";
      sum(); });
    b._auto = () => { const am = b.querySelector(".spm .on").dataset.m === "am"; if (am) { const tot = totalOf(b) || 0, all = [...b.querySelectorAll(".spa")], typed = all.filter(i => i.dataset.auto !== "1" && num(i) > 0), emp = all.filter(i => i.dataset.auto === "1" || !(num(i) > 0));
        if (tot > 0 && emp.length === 1 && typed.length) { const rest = Math.round((tot - typed.reduce((q, i) => q + num(i), 0)) * 100) / 100; emp[0].value = rest > 0 ? fmtN(rest) : ""; emp[0].dataset.auto = rest > 0 ? "1" : ""; }
        else emp.forEach(i => { if (i.dataset.auto === "1") { i.value = ""; i.dataset.auto = ""; } }); } sum(); };
    b.querySelectorAll(".spa").forEach(i => i.addEventListener("input", () => { i.dataset.auto = ""; b._auto(); })); b.querySelectorAll(".spm button").forEach(x => x.addEventListener("click", () => b._auto())); sum(); });
  if (!root._spl) { root._spl = 1; root.addEventListener("input", e => { if (!e.target.classList.contains("spa")) root.querySelectorAll(".spblk").forEach(b => b._auto ? b._auto() : b._sum && b._sum()); }); }
}
function splitRead(b, a) {
  const am = b.querySelector(".spm .on").dataset.m === "am";
  if (!am) return {sp: [...b.querySelectorAll(".spc")].filter(x => x.checked).map(x => x.value), sh: null};
  const sh = {}; let sm = 0; b.querySelectorAll(".spa").forEach(i => { const v = Math.round(parseFloat(String(i.value).replace(",", ".")) * 100) / 100; if (v > 0) { sh[i.dataset.p] = v; sm += v; } });
  const ks = Object.keys(sh); if (!ks.length) return {sp: [], sh: null};
  if (Math.abs(a - sm) > 1.005) return {err: "Kwoty osób muszą się sumować do kwoty wydatku (różnica maks. 1)."};
  return {sp: ks, sh};
}
