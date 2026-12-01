/* === import dni narciarskich z Apple Health (export.zip / export.xml): parser w przeglądarce, dopasowanie ośrodków, grupowanie w wizyty, ekran importu; pola stay.km/vm/dl === */
// Zapis wizyty z importu: stay = {y, m, d (dni), km, vm (max km/h), dl:[{t:"RRRR-MM-DD", km, vm}]}; migrate() w 03-state.js zachowuje te pola.
const HI = {gap: 2, maxKm: 40, vmMax: 150, G: [], off: new Set(), busy: false};   // gap: największa różnica dat dwóch dni narciarskich w jednej wizycie (2 = jeden dzień przerwy)

const hiNorm = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const hiUnent = s => s.replace(/&(#x?[0-9a-fA-F]+|amp|lt|gt|quot|apos);/g, (m, e) => e[0] === "#" ? String.fromCodePoint(e[1] === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : ({amp: "&", lt: "<", gt: ">", quot: '"', apos: "'"}[e]));
function hiAttrs(tag) { const o = {}; tag.replace(/([A-Za-z_:][\w:.-]*)="([^"]*)"/g, (m, k, v) => { o[k] = hiUnent(v); return m; }); return o; }
const hiNum = s => { const n = parseFloat(String(s).replace(",", ".")); return isFinite(n) ? n : null; };
const hiKm = (v, u) => { const n = hiNum(v); if (n == null) return null; u = String(u || "km").toLowerCase(); return u === "m" ? n / 1000 : u === "mi" ? n * 1.609344 : n; };
const hiKmh = s => { const n = hiNum(s); if (n == null) return null; const u = String(s).toLowerCase(); return /m\/s/.test(u) && !/km/.test(u) ? n * 3.6 : /mph|mi\/h/.test(u) ? n * 1.609344 : n; };   // domyślnie km/h

/* jeden blok <Workout …>…</Workout> → {date, km, vm, name, route} albo null (inny sport) */
function hiParseWorkout(block) {
  const a = hiAttrs(block.slice(0, block.indexOf(">") + 1));
  if (!/DownhillSkiing|Snowboarding/.test(a.workoutActivityType || "")) return null;
  const date = (a.startDate || "").slice(0, 10); if (!/^\d{4}-\d\d-\d\d$/.test(date)) return null;
  let km = null, vm = null, name = "", route = "";
  for (const m of block.matchAll(/<MetadataEntry\s[^>]*>/g)) {
    const t = hiAttrs(m[0]), k = t.key || "";
    if (k === "CCMetadataKeyActivityComment") name = (t.value || "").trim();
    else if (/maximumspeed|maxspeed/i.test(k)) vm = hiKmh(t.value);
  }
  for (const m of block.matchAll(/<WorkoutStatistics\s[^>]*>/g)) { const t = hiAttrs(m[0]); if (/DistanceDownhillSnowSports/.test(t.type || "") && t.sum != null) km = (km || 0) + (hiKm(t.sum, t.unit) || 0); }
  if (km == null && a.totalDistance != null) km = hiKm(a.totalDistance, a.totalDistanceUnit);
  const f = block.match(/<FileReference\s[^>]*>/); if (f) route = hiAttrs(f[0]).path || "";
  if (vm != null && vm > HI.vmMax) vm = null;   // błędy GPS (np. 308 km/h) odpadają
  const tm = x => Date.parse(String(x || "").replace(" ", "T").replace(" ", "").replace(/([+-]\d\d)(\d\d)$/, "$1:$2"));
  return {date, km: km || 0, vm, name, route, s: tm(a.startDate), e: tm(a.endDate)};
}
/* ten sam dzień bywa zapisany kilka razy (Ski Tracks + kopia ze Stravy lub zegarka, także krótkie puste wpisy): zostaje jeden trening na przedział czasu,
   pierwszeństwo ma wpis z nazwą miejsca (Ski Tracks), potem z trasą GPS, potem dłuższy; wpisy bez dystansu odpadają */
function hiDedup(work) {
  const L = work.filter(w => w.km >= 0.05).sort((a, b) => (!!b.name - !!a.name) || (!!b.route - !!a.route) || ((b.e - b.s) || 0) - ((a.e - a.s) || 0)), keep = [];
  for (const w of L) if (!(isFinite(w.s) && isFinite(w.e) && keep.some(k => k.s <= w.e && w.s <= k.e))) keep.push(w);
  return keep;
}

/* przepływowe czytanie export.xml: nie trzyma w pamięci całego pliku (bywa >1 GB), bierze tylko bloki <Workout> */
async function hiScanXml(stream, onWorkout, onProgress) {
  const rd = stream.getReader(), dec = new TextDecoder("utf-8"); let buf = "", seen = 0, fin = false;
  while (!fin) {
    const r = await rd.read(); fin = r.done;
    if (r.value) { buf += dec.decode(r.value, {stream: true}); seen += r.value.length; }
    for (;;) {
      const i = buf.indexOf("<Workout ");
      if (i < 0) { buf = buf.slice(-12); break; }
      const k = buf.indexOf(">", i); if (k < 0) { buf = buf.slice(i); break; }
      let end;
      if (buf[k - 1] === "/") end = k + 1;
      else { const j = buf.indexOf("</Workout>", k); if (j < 0) { buf = buf.slice(i); break; } end = j + 10; }
      onWorkout(buf.slice(i, end)); buf = buf.slice(end);
    }
    if (onProgress) onProgress(seen);
  }
}

/* minimalny czytnik ZIP (stored + deflate, ZIP64) bez bibliotek; DecompressionStream jest w Safari 16.4+, Chrome, Firefox */
async function hiZipIndex(file) {
  const n = file.size, tl = Math.min(n, 70000), tail = new DataView(await file.slice(n - tl).arrayBuffer());
  let e = -1; for (let i = tl - 22; i >= 0; i--) if (tail.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error("To nie jest plik ZIP.");
  let cnt = tail.getUint16(e + 10, true), cdSize = tail.getUint32(e + 12, true), cdOff = tail.getUint32(e + 16, true);
  if ((cnt === 0xFFFF || cdSize === 0xFFFFFFFF || cdOff === 0xFFFFFFFF) && e >= 20 && tail.getUint32(e - 20, true) === 0x07064b50) {
    const z = new DataView(await file.slice(Number(tail.getBigUint64(e - 12, true)), Number(tail.getBigUint64(e - 12, true)) + 56).arrayBuffer());
    cnt = Number(z.getBigUint64(32, true)); cdSize = Number(z.getBigUint64(40, true)); cdOff = Number(z.getBigUint64(48, true));
  }
  const cd = new DataView(await file.slice(cdOff, cdOff + cdSize).arrayBuffer()), td = new TextDecoder(), out = []; let p = 0;
  for (let i = 0; i < cnt && p + 46 <= cd.byteLength && cd.getUint32(p, true) === 0x02014b50; i++) {
    const meth = cd.getUint16(p + 10, true), nl = cd.getUint16(p + 28, true), xl = cd.getUint16(p + 30, true), cl = cd.getUint16(p + 32, true);
    let cs = cd.getUint32(p + 20, true), us = cd.getUint32(p + 24, true), lo = cd.getUint32(p + 42, true);
    const name = td.decode(new Uint8Array(cd.buffer, p + 46, nl));
    if (cs === 0xFFFFFFFF || us === 0xFFFFFFFF || lo === 0xFFFFFFFF) {
      let q = p + 46 + nl; const qe = q + xl;
      while (q + 4 <= qe) { const id = cd.getUint16(q, true), sz = cd.getUint16(q + 2, true); if (id === 1) { let o = q + 4; if (us === 0xFFFFFFFF) { us = Number(cd.getBigUint64(o, true)); o += 8; } if (cs === 0xFFFFFFFF) { cs = Number(cd.getBigUint64(o, true)); o += 8; } if (lo === 0xFFFFFFFF) lo = Number(cd.getBigUint64(o, true)); break; } q += 4 + sz; }
    }
    out.push({name, meth, cs, us, lo}); p += 46 + nl + xl + cl;
  }
  return out;
}
async function hiZipStream(file, en) {
  const h = new DataView(await file.slice(en.lo, en.lo + 30).arrayBuffer()), st = en.lo + 30 + h.getUint16(26, true) + h.getUint16(28, true), s = file.slice(st, st + en.cs).stream();
  if (en.meth === 0) return s;
  if (en.meth === 8) return s.pipeThrough(new DecompressionStream("deflate-raw"));
  throw new Error("Nieobsługiwana kompresja w ZIP.");
}
const hiZipText = async (file, en) => new Response(await hiZipStream(file, en)).text();

/* dopasowanie nazwy z Ski Tracks (CCMetadataKeyActivityComment) do ośrodka; remis poniżej dokładnego trafienia = brak (użytkownik wybierze sam) */
function hiMatchName(name) {
  const q = hiNorm(name); if (!q) return null;
  let best = null, bs = 0, tie = false;
  for (const r of WINTER.R) {
    const ks = [r.n, r.full, r.l].map(hiNorm).filter(Boolean); let s = 0;
    if (ks.includes(q)) s = 100;
    else if (q.length >= 4 && ks.some(k => (" " + k + " ").includes(" " + q + " "))) s = 50;
    else if (ks.some(k => k.length >= 4 && (" " + q + " ").includes(" " + k + " "))) s = 30;
    if (s > bs) { bs = s; best = r; tie = false; } else if (s && s === bs && s < 100) tie = true;
  }
  if (best && !tie) return best;
  if (best || tie) return null;
  // po słowach: wszystkie znaczące słowa nazwy muszą wystąpić w nazwie ośrodka (także jako przedrostek, np. pitztal ≈ pitztaler); mniej nadmiarowych słów = lepiej
  const qt = hiTok(q); if (!qt.length) return null; let b2 = null, bx = 99, t2 = false;
  for (const r of WINTER.R) {
    const kt = [...new Set([r.n, r.full, r.l].flatMap(x => hiTok(hiNorm(x))))];
    if (!qt.every(t => kt.some(k => k === t || (t.length >= 5 && k.length >= 5 && (k.startsWith(t) || t.startsWith(k)))))) continue;
    const x = kt.length - qt.length; if (x < bx) { bx = x; b2 = r; t2 = false; } else if (x === bx) t2 = true;
  }
  return b2 && !t2 ? b2 : null;
}
const HI_STOP = new Set("gletscher glacier ski skigebiet skiarena arena resort region dorf village di del della am im in an der die das und and de la le les the st sankt".split(" "));
const hiTok = q => q.split(" ").filter(t => t.length >= 3 && !HI_STOP.has(t));
function hiNearest(lat, lon, max) {
  let best = null, bd = max || HI.maxKm; const rad = Math.PI / 180;
  for (const r of WINTER.R) {
    const y = +r.y, x = +r.x; if (!isFinite(y) || !isFinite(x)) continue;
    const a = Math.sin((y - lat) * rad / 2) ** 2 + Math.cos(lat * rad) * Math.cos(y * rad) * Math.sin((x - lon) * rad / 2) ** 2, d = 12742 * Math.asin(Math.sqrt(a));
    if (d < bd) { bd = d; best = r; }
  }
  HI.lastD = best ? bd : null;
  return best;
}
function hiFirstPt(gpx) { const m = gpx.match(/<trkpt\s[^>]*>/); if (!m) return null; const t = hiAttrs(m[0]), la = hiNum(t.lat), lo = hiNum(t.lon); return la == null || lo == null ? null : [la, lo]; }

/* lista treningów → grupy (klucz = ośrodek, "n:nazwa" nierozpoznana nazwa albo "d:data" dzień bez nazwy), każda z mapą dni.
   Kolejność rozpoznawania: nazwa z Ski Tracks → trasa GPS (nazwa lub jej brak) → OpenStreetMap (hiSearchNames) → sąsiednie dni (hiInferDays) → ręcznie */
async function hiBuild(work, gpxOf) {
  const G = new Map();
  for (const w of work) {
    let id = null, key, label, via = "", hint = "";
    if (w.name) { const r = hiMatchName(w.name); if (r) id = r.id; key = id || "n:" + hiNorm(w.name); label = w.name; }
    else {
      let r = null; if (w.route && gpxOf) { try { const pt = hiFirstPt(await gpxOf(w.route) || ""); if (pt) { r = hiNearest(pt[0], pt[1]); if (!r) { const q = hiNearest(pt[0], pt[1], 150); if (q) hint = q.n + " (~" + Math.round(HI.lastD) + " km)"; } } } catch (e) {} }
      if (r) { id = r.id; via = "trasa GPS"; } key = id || "d:" + w.date; label = "Bez nazwy miejsca";   // dni bez nazwy: osobny wiersz na każdy dzień
    }
    let g = G.get(key); if (!g) G.set(key, g = {key, label, id, days: new Map(), hint, routes: []});
    if (!id && w.route && g.routes.length < 8) g.routes.push(w.route);
    const d = g.days.get(w.date); if (d) { d.km += w.km; d.vm = Math.max(d.vm || 0, w.vm || 0) || null; if (via) d.via = via; } else g.days.set(w.date, via ? {km: w.km, vm: w.vm, via} : {km: w.km, vm: w.vm});
  }
  const gs = [...G.values()];
  if (gpxOf) for (const g of gs) if (!g.id && g.key.startsWith("n:")) await hiByGps(g, gpxOf);
  return gs;
}
/* nazwa nieznana w bazie (np. „St Moritz Dorf”): pierwszy punkt trasy z każdego dnia → najbliższy ośrodek, wygrywa większość dni (jeden dzień „obok” nie zmienia wyniku) */
async function hiByGps(g, gpxOf) {
  const votes = new Map();
  for (const path of g.routes) { try { const pt = hiFirstPt(await gpxOf(path) || ""), r = pt && hiNearest(pt[0], pt[1], 30); if (r) votes.set(r.id, (votes.get(r.id) || 0) + 1); } catch (e) {} }
  let best = null, bn = 0; votes.forEach((n, id) => { if (n > bn) { bn = n; best = id; } });
  if (best) { g.id = best; g.via = "trasa GPS"; }
}
/* dzień bez nazwy i bez trasy: bierze ośrodek z sąsiednich dni (ten sam dzień, potem ±1, ±2), ale tylko gdy nie ma wątpliwości */
const hiIso = n => new Date(n * 864e5).toISOString().slice(0, 10);
function hiInferDays() {
  const at = new Map(); HI.G.forEach(g => { if (g.id) g.days.forEach((x, t) => at.set(t, g.id)); });
  HI.G.forEach(g => { if (g.id || !g.key.startsWith("d:")) return;
    const n = hiDn([...g.days.keys()][0]), ids = new Set();
    for (const k of [0, 1, 2]) { [at.get(hiIso(n - k)), at.get(hiIso(n + k))].forEach(i => { if (i) ids.add(i); }); if (ids.size) break; }
    if (ids.size === 1) { g.id = [...ids][0]; g.via = "sąsiednie dni"; } });
}

/* nierozpoznane nazwy: wyszukanie w OpenStreetMap (Nominatim, jak przy zgłaszaniu brakującego miejsca) i najbliższy ośrodek z bazy; wysyłana jest tylko sama nazwa, max 1 zapytanie/s */
async function hiSearchNames(say) {
  const todo = HI.G.filter(g => !g.id && g.key.startsWith("n:") && g.key.length > 2);
  for (let i = 0; i < todo.length; i++) {
    const g = todo[i]; if (say) say(`Szukam nazw w OpenStreetMap… ${i + 1}/${todo.length}`);
    try {
      const r = await fetch("https://nominatim.openstreetmap.org/search?format=jsonv2&limit=3&accept-language=en&q=" + encodeURIComponent(g.label)), j = await r.json();
      for (const x of Array.isArray(j) ? j : []) { const rs = hiNearest(+x.lat, +x.lon); if (rs) { g.id = rs.id; g.via = "wyszukiwanie nazwy"; break; } }
    } catch (e) {}
    if (i < todo.length - 1) await new Promise(res => setTimeout(res, 1100));
  }
}

/* dni jednego ośrodka → wizyty (kolejne dni, także z jednym dniem przerwy; dłuższa przerwa = nowa wizyta) */
const hiDn = s => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 864e5;
function hiVisits(days) {
  const ds = [...days.keys()].sort(), out = []; let cur = null, prev = null;
  for (const t of ds) {
    if (!cur || hiDn(t) - hiDn(prev) > HI.gap) { cur = {y: t.slice(0, 4), m: t.slice(5, 7), dl: []}; out.push(cur); }
    const x = days.get(t); cur.dl.push({t, km: Math.round(x.km * 10) / 10, vm: x.vm == null ? null : Math.round(x.vm * 10) / 10}); prev = t;
  }
  out.forEach(v => hiSum(v));
  return out;
}
function hiSum(v) { v.d = v.dl.length; v.km = Math.round(v.dl.reduce((a, x) => a + x.km, 0) * 10) / 10; v.vm = v.dl.reduce((a, x) => Math.max(a, x.vm || 0), 0) || null; return v; }
function hiPlaces() {
  const by = new Map();
  HI.G.forEach(g => { if (!g.id) return; let p = by.get(g.id); if (!p) by.set(g.id, p = {id: g.id, days: new Map(), notes: [], gps: []});
    const ds = [...g.days.keys()].sort();
    if (g.via) p.notes.push(g.key[0] === "d" ? `${hiDm(ds[0])}.${ds[0].slice(0, 4)} bez nazwy (${g.via})` : `„${g.label}” (${g.via})`);
    g.days.forEach((x, t) => { if (x.via && !g.via) p.gps.push(t); const d = p.days.get(t); if (d) { d.km += x.km; d.vm = Math.max(d.vm || 0, x.vm || 0) || null; } else p.days.set(t, {km: x.km, vm: x.vm}); }); });
  return [...by.values()].map(p => { if (p.gps.length) p.notes.push(`bez nazwy ${p.gps.sort().map(hiDm).join(", ")} (trasa GPS)`); p.visits = hiVisits(p.days); p.on = !HI.off.has(p.id); return p; }).sort((a, b) => (byIdW[a.id].n || "").localeCompare(byIdW[b.id].n || ""));
}

/* zapis do wVisits; powtórny import nie dubluje dni (porównanie po dl[].t), ręczną wizytę z tego samego miesiąca bez dl uzupełnia danymi */
function hiApply(places) {
  let np = 0, nv = 0, nd = 0;
  places.forEach(p => { if (!p.on) return;
    const e = wVisits[p.id] || (wVisits[p.id] = newEntry("v")); e.s = "v"; if (!Array.isArray(e.stays)) e.stays = [];
    const have = new Set(); e.stays.forEach(s => (s.dl || []).forEach(x => have.add(x.t)));
    let did = false;
    p.visits.forEach(v => {
      const dl = v.dl.filter(x => !have.has(x.t)); if (!dl.length) return;
      const nvis = hiSum({y: dl[0].t.slice(0, 4), m: dl[0].t.slice(5, 7), dl}), man = e.stays.find(s => !s.dl && String(s.y) === nvis.y && (!s.m || s.m === nvis.m));
      if (man) Object.assign(man, {y: nvis.y, m: nvis.m, d: nvis.d, km: nvis.km, vm: nvis.vm, dl}); else e.stays.push(nvis);
      nv++; nd += dl.length; did = true;
    });
    if (did) { np++; e.stays = sortStays(e.stays); }
  });
  scheduleSave(); renderAll();
  return {np, nv, nd};
}

/* ---------- ekran importu ---------- */
const hiF = (n, d) => (Math.round(n * (d === 0 ? 1 : 10)) / (d === 0 ? 1 : 10)).toString().replace(".", ",");
const hiDm = t => t.slice(8, 10) + "." + t.slice(5, 7);
function hiRange(v) { const a = v.dl[0].t, b = v.dl[v.dl.length - 1].t; return a === b ? hiDm(a) + "." + a.slice(0, 4) : hiDm(a) + "–" + hiDm(b) + "." + b.slice(0, 4); }
const hiSumTxt = v => `${v.d} ${plur(v.d, "dzień", "dni", "dni")} · ${hiF(v.km)} km${v.vm ? " · max " + hiF(v.vm) + " km/h" : ""}`;
function hiDays(v) { return v.dl.map(x => `<div class="hid"><span>${hiDm(x.t)}.${x.t.slice(0, 4)}</span><span>${hiF(x.km)} km${x.vm ? " · max " + hiF(x.vm) + " km/h" : ""}</span></div>`).join(""); }
/* rozwijane podsumowanie wizyty pod wierszem wizyty w karcie ośrodka (11-sheet.js) */
const hiOwn = st => ({d: +st.d > 0 ? +st.d : st.dl.length, km: +st.km || 0, vm: +st.vm || null});   /* sumy wizyty z importu są edytowalne (st.d/km/vm); lista dni z `dl` zostaje surowym szczegółem */
function hiStayDet(st, rng, ix) { return st && st.dl && st.dl.length ? `<div class="hidet"${ix == null ? "" : ` data-i="${ix}"`}><button type="button" class="hisum" onclick="this.parentNode.classList.toggle('open')">${rng ? hiRange(st) + " · " : ""}<span class="hist">${hiSumTxt(hiOwn(st))}</span> <span class="hic">▾</span></button><div class="hidl">${hiDays(st)}</div></div>` : ""; }

function openHealthImport() {
  HI.G = []; HI.off = new Set();
  ovBox().innerHTML = `<div class="card"><h3>Import z Apple Health</h3>
    <div class="small">Wybierz plik export.zip (Zdrowie → zdjęcie profilu → „Eksportuj wszystkie dane zdrowotne”) albo wypakowany export.xml. Plik jest czytany tylko na tym urządzeniu i nigdzie nie jest wysyłany (poza nazwami ośrodków, których nie rozpozna: te wyszuka w OpenStreetMap). Aplikacja bierze tylko treningi narciarskie: gdzie byłeś, ile dni i kilometrów oraz maksymalną prędkość.</div>
    <div class="fld" style="margin-top:10px"><input type="file" id="hifile" accept=".zip,.xml,application/zip,text/xml"></div>
    <div class="small" id="histat"></div><div id="hires"></div>
    <div style="margin-top:10px"><button class="btn" id="hiclose" style="width:100%">Zamknij</button></div></div>`;
  $("hiclose").onclick = closeAccount;
  $("hifile").onchange = e => { const f = e.target.files && e.target.files[0]; if (f) hiRun(f); };
}
async function hiRun(file) {
  if (HI.busy) return; HI.busy = true; const st = $("histat"), say = t => { if (st) st.textContent = t; };
  try {
    const work = []; let zip = null, gpxOf = null; const isZip = /\.zip$/i.test(file.name) || file.type === "application/zip";
    say("Czytam plik…");
    if (isZip) {
      zip = await hiZipIndex(file);
      const xml = zip.filter(z => /\.xml$/i.test(z.name) && !/cda/i.test(z.name)).sort((a, b) => b.us - a.us)[0];
      if (!xml) throw new Error("W ZIP nie ma pliku export.xml.");
      const rt = new Map(zip.filter(z => /\.gpx$/i.test(z.name)).map(z => [z.name.split("/").pop(), z]));
      gpxOf = async path => { const en = rt.get(String(path).split("/").pop()); return en ? hiZipText(file, en) : ""; };
      await hiScanXml(await hiZipStream(file, xml), b => { const w = hiParseWorkout(b); if (w) work.push(w); }, n => say("Czytam treningi… " + Math.min(99, Math.round(n / Math.max(1, xml.us) * 100)) + "%"));
    } else await hiScanXml(file.stream(), b => { const w = hiParseWorkout(b); if (w) work.push(w); }, n => say("Czytam treningi… " + Math.min(99, Math.round(n / Math.max(1, file.size) * 100)) + "%"));
    const raw = work.length; work.splice(0, raw, ...hiDedup(work.slice()));
    if (!work.length) { say("Nie znalazłem treningów narciarskich w tym pliku."); HI.busy = false; return; }
    say("Dopasowuję ośrodki…"); HI.G = await hiBuild(work, gpxOf); HI.off = new Set(); await hiSearchNames(say); hiInferDays(); say(`Znaleziono ${work.length} ${plur(work.length, "trening", "treningi", "treningów")} narciarskich` + (raw > work.length ? ` (pominięto ${raw - work.length} zdublowanych lub pustych wpisów, np. kopii ze Stravy).` : "."));
    hiRender();
  } catch (e) { say("Nie udało się odczytać pliku: " + (e && e.message || e)); }
  HI.busy = false;
}
function hiRender() {
  const box = $("hires"); if (!box) return;
  const places = hiPlaces(), un = HI.G.filter(g => !g.id).sort((a, b) => [...a.days.keys()].sort()[0].localeCompare([...b.days.keys()].sort()[0])), opts = `<option value="">— wybierz ośrodek —</option>` + WINTER.R.slice().sort((a, b) => a.n.localeCompare(b.n)).map(r => `<option value="${esc(r.id)}">${esc(r.n)} (${esc(r.c)})</option>`).join("");
  const on = places.filter(p => p.on), tv = on.reduce((a, p) => a + p.visits.length, 0), td = on.reduce((a, p) => a + p.days.size, 0);
  box.innerHTML = (un.length ? `<div class="sect"><div class="sh"><b>Do przypisania</b></div><div class="small">Tych nazw nie rozpoznałem. Wybierz ośrodek albo zostaw bez wyboru, żeby je pominąć.</div>${un.map((g, i) => `<div class="hiun"><div><b>${esc(g.label)}</b> <span class="small">${g.days.size} ${plur(g.days.size, "dzień", "dni", "dni")}</span></div><div class="small">${[...g.days.keys()].sort().map(t => hiDm(t) + "." + t.slice(0, 4) + " (" + hiF(g.days.get(t).km) + " km)").join(", ")}</div>${g.hint ? `<div class="small">Najbliższy ośrodek w bazie: ${esc(g.hint)}</div>` : ""}<select class="sel hisel" data-k="${esc(g.key)}">${opts}</select></div>`).join("")}</div>` : "")
    + `<div class="sect"><div class="sh"><b>Ośrodki (${places.length})</b></div>${places.map(p => { const r = byIdW[p.id], km = p.visits.reduce((a, v) => a + v.km, 0), vm = p.visits.reduce((a, v) => Math.max(a, v.vm || 0), 0);
      return `<div class="hipl"><label class="hihead"><input type="checkbox" class="hion" data-id="${esc(p.id)}" ${p.on ? "checked" : ""}><span><b>${esc(r.n)}</b><span class="small"> ${esc(r.c)} · ${p.visits.length} ${plur(p.visits.length, "wizyta", "wizyty", "wizyt")} · ${p.days.size} ${plur(p.days.size, "dzień", "dni", "dni")} · ${hiF(km)} km${vm ? " · max " + hiF(vm) + " km/h" : ""}</span></span></label>${p.notes && p.notes.length ? `<div class="small" style="margin:2px 0 4px 26px">Dopasowane automatycznie: ${p.notes.map(esc).join("; ")}. Jeśli to pomyłka, odznacz.</div>` : ""}${p.visits.slice().reverse().map(v => `<div class="hidet"><button type="button" class="hisum" onclick="this.parentNode.classList.toggle('open')">${hiRange(v)} · ${hiSumTxt(v)} <span class="hic">▾</span></button><div class="hidl">${hiDays(v)}</div></div>`).join("")}</div>`; }).join("") || '<div class="small">Brak rozpoznanych ośrodków.</div>'}</div>`
    + `<button class="btn pri" id="hiadd" style="width:100%;margin-top:6px" ${tv ? "" : "disabled"}>Dodaj do mapy (${on.length} ${plur(on.length, "ośrodek", "ośrodki", "ośrodków")}, ${tv} ${plur(tv, "wizyta", "wizyty", "wizyt")}, ${td} ${plur(td, "dzień", "dni", "dni")})</button><div class="small" style="margin-top:4px">Dni dodane wcześniej tym importem są pomijane, a wizyta wpisana ręcznie w tym samym miesiącu zostanie uzupełniona danymi z importu.</div>`;
  box.querySelectorAll(".hisel").forEach(s => s.onchange = () => { const g = HI.G.find(x => x.key === s.dataset.k); if (g) { g.id = s.value || null; hiRender(); } });
  box.querySelectorAll(".hion").forEach(c => c.onchange = () => { if (c.checked) HI.off.delete(c.dataset.id); else HI.off.add(c.dataset.id); hiRender(); });
  const add = $("hiadd"); if (add) add.onclick = () => { const r = hiApply(places); closeAccount(); toast(`Dodano ${r.nv} ${plur(r.nv, "wizytę", "wizyty", "wizyt")} (${r.nd} ${plur(r.nd, "dzień", "dni", "dni")}) w ${r.np} ${plur(r.np, "ośrodku", "ośrodkach", "ośrodkach")} ✓`); };
}
