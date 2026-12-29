/* === import dni narciarskich z Apple Health (export.zip / export.xml): parser w przeglądarce, dopasowanie ośrodków, grupowanie w wizyty, ekran importu; pola stay.km/vm/dl === */
// Zapis wizyty z importu: stay = {y, m, d (dni), km, vm (max km/h), dl:[{t:"RRRR-MM-DD", km, vm}]}; migrate() w 03-state.js zachowuje te pola.
const HI = { C: new Map(), split: new Set(), gap: 4, maxKm: 40, gpsKm: 15, townKm: 8, vmMax: 150, G: [], off: new Set(), busy: false }; // gap: największa różnica dat dwóch dni narciarskich w jednej wizycie bez pytania (4 = do 3 dni przerwy)

const hiNorm = s =>
  String(s || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
const hiUnent = s =>
  s.replace(/&(#x?[0-9a-fA-F]+|amp|lt|gt|quot|apos);/g, (m, e) =>
    e[0] === "#"
      ? String.fromCodePoint(e[1] === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10))
      : { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" }[e]
  );
function hiAttrs(tag) {
  const o = {};
  tag.replace(/([A-Za-z_:][\w:.-]*)="([^"]*)"/g, (m, k, v) => {
    o[k] = hiUnent(v);
    return m;
  });
  return o;
}
const hiNum = s => {
  const n = parseFloat(String(s).replace(",", "."));
  return isFinite(n) ? n : null;
};
const hiKm = (v, u) => {
  const n = hiNum(v);
  if (n == null) return null;
  u = String(u || "km").toLowerCase();
  return u === "m" ? n / 1000 : u === "mi" ? n * 1.609344 : n;
};
const hiKmh = s => {
  const n = hiNum(s);
  if (n == null) return null;
  const u = String(s).toLowerCase();
  return /m\/s/.test(u) && !/km/.test(u) ? n * 3.6 : /mph|mi\/h/.test(u) ? n * 1.609344 : n;
}; // domyślnie km/h

/* jeden blok <Workout …>…</Workout> → {date, km, vm, name, route} albo null (inny sport) */
function hiParseWorkout(block) {
  const a = hiAttrs(block.slice(0, block.indexOf(">") + 1));
  if (!/DownhillSkiing|Snowboarding/.test(a.workoutActivityType || "")) return null;
  const date = (a.startDate || "").slice(0, 10);
  if (!/^\d{4}-\d\d-\d\d$/.test(date)) return null;
  let km = null,
    vm = null,
    name = "",
    route = "";
  for (const m of block.matchAll(/<MetadataEntry\s[^>]*>/g)) {
    const t = hiAttrs(m[0]),
      k = t.key || "";
    if (k === "CCMetadataKeyActivityComment") name = (t.value || "").trim();
    else if (/maximumspeed|maxspeed/i.test(k)) vm = hiKmh(t.value);
  }
  for (const m of block.matchAll(/<WorkoutStatistics\s[^>]*>/g)) {
    const t = hiAttrs(m[0]);
    if (/DistanceDownhillSnowSports/.test(t.type || "") && t.sum != null) km = (km || 0) + (hiKm(t.sum, t.unit) || 0);
  }
  if (km == null && a.totalDistance != null) km = hiKm(a.totalDistance, a.totalDistanceUnit);
  const f = block.match(/<FileReference\s[^>]*>/);
  if (f) route = hiAttrs(f[0]).path || "";
  if (vm != null && vm > HI.vmMax) vm = null; // błędy GPS (np. 308 km/h) odpadają
  const tm = x =>
    Date.parse(
      String(x || "")
        .replace(" ", "T")
        .replace(" ", "")
        .replace(/([+-]\d\d)(\d\d)$/, "$1:$2")
    );
  return { date, km: km || 0, vm, name, route, s: tm(a.startDate), e: tm(a.endDate), src: (a.sourceName || "").trim(), hm: (a.startDate || "").slice(11, 16) };
}
/* ten sam dzień bywa zapisany kilka razy (Ski Tracks + zegarek / Strava, albo nagranie wyłączone i włączone od nowa). Puste wpisy i prawie identyczne kopie z tego samego czasu odpadają;
   gdy zostają wpisy z różnym dystansem, powstaje jedna pozycja z listą `alts` i wyborem w HI.C: "m" = zsumuj, liczba = tylko ten wpis.
   Domyślnie: wpisy z tego samego czasu → pierwszy (z nazwą miejsca, potem z trasą, potem dłuższy), rozłączne → suma. Różne nazwy tego samego dnia to różne miejsca. */
const hiOver = (a, b) => isFinite(a.s) && isFinite(a.e) && isFinite(b.s) && isFinite(b.e) && a.s <= b.e && b.s <= a.e;
const hiSame = (a, b) => Math.abs(a.km - b.km) <= Math.max(0.3, 0.03 * Math.max(a.km, b.km));
function hiDedup(work) {
  const L = work.filter(w => w.km >= 0.05).sort((a, b) => !!b.name - !!a.name || !!b.route - !!a.route || (b.e - b.s || 0) - (a.e - a.s || 0)),
    days = new Map(),
    out = [];
  HI.C = new Map();
  for (const w of L) {
    let d = days.get(w.date);
    if (!d) days.set(w.date, (d = []));
    if (!d.some(k => hiSame(k, w) && (hiOver(k, w) || (k.km === w.km && !isFinite(w.s))))) d.push(w);
  }
  days.forEach((d, date) => {
    const names = [...new Set(d.filter(w => w.name).map(w => hiNorm(w.name)))],
      G = names.length ? names.map(n => d.filter(w => w.name && hiNorm(w.name) === n)) : [[]];
    d.filter(w => !names.length || !w.name).forEach(w => (G.find(g => g.some(k => hiOver(k, w))) || G[0]).push(w));
    G.forEach((alts, i) => {
      if (alts.length < 2) {
        if (alts.length) out.push(alts[0]);
        return;
      }
      const cid = date + "#" + i,
        over = alts.some((x, k) => alts.some((y, j) => j > k && hiOver(x, y))),
        c = { cid, date, name: alts[0].name, alts, pick: over ? 0 : "m" };
      HI.C.set(cid, c);
      out.push(Object.assign({}, alts[0], hiPick(c), { route: (alts.find(x => x.route) || {}).route || "", cid }));
    });
  });
  return out;
}
function hiPick(c) {
  if (c.pick !== "m") {
    const x = c.alts[c.pick] || c.alts[0];
    return { km: x.km, vm: x.vm };
  }
  return { km: c.alts.reduce((a, x) => a + x.km, 0), vm: c.alts.reduce((a, x) => Math.max(a, x.vm || 0), 0) || null };
}

/* pliki GPX (Android: Ski Tracks, Slopes, zegarek, Strava): jeden plik = jeden trening; liczone są tylko odcinki w dół (bez wyciągów) */
/* punkty z pliku GPX: [{la, lo, t, el}] po czasie */
function hiGpxPts(text) {
  const P = [];
  for (const m of String(text).matchAll(/<trkpt\s([^>]*?)(\/>|>([\s\S]*?)<\/trkpt>)/g)) {
    const a = hiAttrs("<p " + m[1] + ">"),
      la = hiNum(a.lat),
      lo = hiNum(a.lon),
      body = m[3] || "",
      t = Date.parse((body.match(/<time>([^<]+)<\/time>/) || [])[1] || ""),
      el = hiNum((body.match(/<ele>([^<]+)<\/ele>/) || [])[1]);
    if (la != null && lo != null && isFinite(t)) P.push({ la, lo, t, el });
  }
  return P.sort((a, b) => a.t - b.t);
}
/* ślad w tym samym kształcie co nagranie, żeby nrDay policzył zjazdy */
function hiTrace(P) {
  const Q = [];
  let z = null;
  P.forEach(p => {
    const q = [p.lo, p.la, Math.round((p.t - P[0].t) / 100) / 10, p.el ?? null, 8];
    if (z && (q[2] <= z[2] || (q[2] - z[2] < 25 && rnM(z, q) < 8))) return;
    if (z && q[2] - z[2] > NR_GAP && rnM(z, q) > 40) q[5] = 1;
    Q.push((z = q));
  });
  return Q.length > 20 ? { t0: P[0].t, P: Q } : null;
}
/* ślady dnia z importu: gotowe (GPX, .db) albo czytane dopiero przy liczeniu (export.zip) */
const hiAddPts = (day, x) => x && (HI.pts.get(day) || HI.pts.set(day, []).get(day)).push(x);
/* po dodaniu dni: zjazdy dla dni ze śladem; old = także dla dni dodanych wcześniej (ich km i prędkość zostają). job.stop i job.back służą „Cofnij” */
async function hiRuns(places, old, had, job = { back: [] }) {
  HI.run = job;
  try {
    return await hiRuns1(places, old, had, job);
  } finally {
    HI.run = null;
    trkSoon(9000);
  }
}
async function hiRuns1(places, old, had, job) {
  const todo = [],
    from = Date.now();
  places
    .filter(p => p.on)
    .forEach(p => p.visits.forEach(v => v.dl.forEach(x => HI.pts && HI.pts.has(x.t) && (old || !had.has(p.id + "|" + x.t)) && todo.push([p.id, x.t]))));
  let n = 0;
  const pts = HI.pts;
  for (const [i, [id, day]] of todo.entries()) {
    /* pierwsze sekundy należą do paska z „Cofnij” */
    if (i % 5 === 0 && Date.now() - from > 7000) toast(`${tr("Liczę zjazdy…")} ${i + 1}/${todo.length}`);
    const G = [];
    for (const x of pts.get(day)) {
      try {
        const g = x.load ? await x.load() : x;
        if (g) G.push(g);
      } catch (e) {}
    }
    const end = g => g.t0 + g.P[g.P.length - 1][2] * 1000,
      over = (a0, a1, b0, b1) => Math.min(a1, b1) - Math.max(a0, b0) > 0.5 * Math.min(a1 - a0, b1 - b0),
      was = skdRaw().find(r => r.place === id && r.day === day && !r.del && (!r.own || r.own === skdOwn())),
      done = was && was.src === "nr" ? [[was.t0 * 1000, was.t1 * 1000]] : []; // własne nagranie ma pierwszeństwo przed plikiem
    let hit = false;
    /* kilka plików jednego dnia: każdy dokłada swój kawałek, a drugi zapis tego samego czasu pomijamy */
    for (const g of G.sort((a, b) => end(b) - b.t0 - (end(a) - a.t0))) {
      if (job.stop) return;
      if (done.some(([a, b]) => over(a, b, g.t0, end(g)))) continue;
      done.push([g.t0, end(g)]);
      try {
        const o = await nrDay(g.P),
          near = nrResorts(g.P, o);
        /* dwa ośrodki jednego dnia: ślad należy tylko do tego, przy którym leży */
        if (!o.D.length || (near.length && !near.some(q => q.r.id === id))) continue;
        const row = skdFromDay({ id: null, src: "gpx", t0: g.t0 }, o, id, day),
          rec = await skdTrace(g.t0, g.P);
        if (job.stop) return;
        if (rec) row.recs = [rec];
        const prev = skdSave(row);
        if (!hit) job.back.push([id, day, prev]);
        hit = true;
      } catch (e) {
        console.warn("zjazdy z importu:", e);
      }
    }
    if (hit) n++;
  }
  if (!todo.length) return;
  setTimeout(() => !job.stop && toast(`${tr("Zjazdy policzone dla dni:")} ${n}`), Math.max(0, 7000 - (Date.now() - from)));
  if (curId && MODE === "w") renderSheet();
}
/* „Cofnij” po imporcie: zatrzymuje liczenie i oddaje dni takie, jakie były */
function hiRunsBack(job) {
  job.stop = true;
  job.back.reverse().forEach(([id, day, prev]) => skdRestore(id, day, prev));
}
function hiGpxWorkout(text, file) {
  const P = hiGpxPts(text);
  if (P.length < 2) return null;
  const dist = (a, b) => {
    const r = Math.PI / 180,
      x = (b.lo - a.lo) * r * Math.cos(((a.la + b.la) * r) / 2),
      y = (b.la - a.la) * r;
    return Math.sqrt(x * x + y * y) * 6371;
  };
  let km = 0,
    vm = 0,
    i = 0;
  for (let j = 1; j < P.length; j++) {
    const sec = (P[j].t - P[i].t) / 1000;
    if (sec < 8) continue;
    const d = dist(P[i], P[j]),
      v = (d / sec) * 3600,
      down = P[i].el == null || P[j].el == null || P[j].el < P[i].el - 0.5;
    if (down && sec < 120 && v >= 6 && v <= HI.vmMax) {
      km += d;
      vm = Math.max(vm, v);
    }
    i = j;
  }
  hiAddPts(isoDay(new Date(P[0].t)), hiTrace(P));
  const t0 = new Date(P[0].t),
    p2 = n => String(n).padStart(2, "0");
  return {
    date: t0.getFullYear() + "-" + p2(t0.getMonth() + 1) + "-" + p2(t0.getDate()),
    km,
    vm: vm || null,
    name: "",
    route: file,
    s: P[0].t,
    e: P[P.length - 1].t,
    src: String(file).split("/").pop(),
    hm: p2(t0.getHours()) + ":" + p2(t0.getMinutes())
  };
}

/* przepływowe czytanie export.xml: nie trzyma w pamięci całego pliku (bywa >1 GB), bierze tylko bloki <Workout> */
async function hiScanXml(stream, onWorkout, onProgress) {
  const rd = stream.getReader(),
    dec = new TextDecoder("utf-8");
  let buf = "",
    seen = 0,
    fin = false;
  while (!fin) {
    const r = await rd.read();
    fin = r.done;
    if (r.value) {
      buf += dec.decode(r.value, { stream: true });
      seen += r.value.length;
    }
    for (;;) {
      const i = buf.indexOf("<Workout ");
      if (i < 0) {
        buf = buf.slice(-12);
        break;
      }
      const k = buf.indexOf(">", i);
      if (k < 0) {
        buf = buf.slice(i);
        break;
      }
      let end;
      if (buf[k - 1] === "/") end = k + 1;
      else {
        const j = buf.indexOf("</Workout>", k);
        if (j < 0) {
          buf = buf.slice(i);
          break;
        }
        end = j + 10;
      }
      onWorkout(buf.slice(i, end));
      buf = buf.slice(end);
    }
    if (onProgress) onProgress(seen);
  }
}

/* minimalny czytnik ZIP (stored + deflate, ZIP64) bez bibliotek; DecompressionStream jest w Safari 16.4+, Chrome, Firefox */
async function hiZipIndex(file) {
  const n = file.size,
    tl = Math.min(n, 70000),
    tail = new DataView(await file.slice(n - tl).arrayBuffer());
  let e = -1;
  for (let i = tl - 22; i >= 0; i--)
    if (tail.getUint32(i, true) === 0x06054b50) {
      e = i;
      break;
    }
  if (e < 0) throw new Error("To nie jest plik ZIP.");
  let cnt = tail.getUint16(e + 10, true),
    cdSize = tail.getUint32(e + 12, true),
    cdOff = tail.getUint32(e + 16, true);
  if ((cnt === 0xffff || cdSize === 0xffffffff || cdOff === 0xffffffff) && e >= 20 && tail.getUint32(e - 20, true) === 0x07064b50) {
    const z = new DataView(await file.slice(Number(tail.getBigUint64(e - 12, true)), Number(tail.getBigUint64(e - 12, true)) + 56).arrayBuffer());
    cnt = Number(z.getBigUint64(32, true));
    cdSize = Number(z.getBigUint64(40, true));
    cdOff = Number(z.getBigUint64(48, true));
  }
  const cd = new DataView(await file.slice(cdOff, cdOff + cdSize).arrayBuffer()),
    td = new TextDecoder(),
    out = [];
  let p = 0;
  for (let i = 0; i < cnt && p + 46 <= cd.byteLength && cd.getUint32(p, true) === 0x02014b50; i++) {
    const meth = cd.getUint16(p + 10, true),
      nl = cd.getUint16(p + 28, true),
      xl = cd.getUint16(p + 30, true),
      cl = cd.getUint16(p + 32, true);
    let cs = cd.getUint32(p + 20, true),
      us = cd.getUint32(p + 24, true),
      lo = cd.getUint32(p + 42, true);
    const name = td.decode(new Uint8Array(cd.buffer, p + 46, nl));
    if (cs === 0xffffffff || us === 0xffffffff || lo === 0xffffffff) {
      let q = p + 46 + nl;
      const qe = q + xl;
      while (q + 4 <= qe) {
        const id = cd.getUint16(q, true),
          sz = cd.getUint16(q + 2, true);
        if (id === 1) {
          let o = q + 4;
          if (us === 0xffffffff) {
            us = Number(cd.getBigUint64(o, true));
            o += 8;
          }
          if (cs === 0xffffffff) {
            cs = Number(cd.getBigUint64(o, true));
            o += 8;
          }
          if (lo === 0xffffffff) lo = Number(cd.getBigUint64(o, true));
          break;
        }
        q += 4 + sz;
      }
    }
    out.push({ name, meth, cs, us, lo });
    p += 46 + nl + xl + cl;
  }
  return out;
}
async function hiZipStream(file, en) {
  const h = new DataView(await file.slice(en.lo, en.lo + 30).arrayBuffer()),
    st = en.lo + 30 + h.getUint16(26, true) + h.getUint16(28, true),
    s = file.slice(st, st + en.cs).stream();
  if (en.meth === 0) return s;
  if (en.meth === 8) return s.pipeThrough(new DecompressionStream("deflate-raw"));
  throw new Error("Nieobsługiwana kompresja w ZIP.");
}
const hiZipText = async (file, en) => new Response(await hiZipStream(file, en)).text();

/* dopasowanie nazwy z Ski Tracks (CCMetadataKeyActivityComment) do ośrodka; remis poniżej dokładnego trafienia = brak (użytkownik wybierze sam) */
function hiMatchName(name) {
  const q = hiNorm(name);
  if (!q) return null;
  let best = null,
    bs = 0,
    tie = false;
  for (const r of WINTER.R) {
    const ks = [r.n, r.full, r.l].map(hiNorm).filter(Boolean);
    let s = 0;
    if (ks.includes(q)) s = 100;
    else if (q.length >= 4 && ks.some(k => (" " + k + " ").includes(" " + q + " "))) s = 50;
    else if (ks.some(k => k.length >= 4 && (" " + q + " ").includes(" " + k + " "))) s = 30;
    if (s > bs) {
      bs = s;
      best = r;
      tie = false;
    } else if (s && s === bs && s < 100) tie = true;
  }
  if (best && !tie) return best;
  if (best || tie) return null;
  // po słowach: wszystkie znaczące słowa nazwy muszą wystąpić w nazwie ośrodka (także jako przedrostek, np. pitztal ≈ pitztaler); mniej nadmiarowych słów = lepiej
  const qt = hiTok(q);
  if (!qt.length) return null;
  let b2 = null,
    bx = 99,
    t2 = false;
  for (const r of WINTER.R) {
    const kt = [...new Set([r.n, r.full, r.l].flatMap(x => hiTok(hiNorm(x))))];
    if (!qt.every(t => kt.some(k => k === t || (t.length >= 5 && k.length >= 5 && (k.startsWith(t) || t.startsWith(k)))))) continue;
    const x = kt.length - qt.length;
    if (x < bx) {
      bx = x;
      b2 = r;
      t2 = false;
    } else if (x === bx) t2 = true;
  }
  return b2 && !t2 ? b2 : null;
}
const HI_STOP = new Set(
  "gletscher glacier ski skigebiet skiarena arena resort region dorf village di del della am im in an der die das und and de la le les the st sankt".split(" ")
);
const hiTok = q => q.split(" ").filter(t => t.length >= 3 && !HI_STOP.has(t));
function hiNearest(lat, lon, max) {
  let best = null,
    bd = max || HI.maxKm;
  const rad = Math.PI / 180;
  for (const r of WINTER.R) {
    const y = +r.y,
      x = +r.x;
    if (!isFinite(y) || !isFinite(x)) continue;
    const a = Math.sin(((y - lat) * rad) / 2) ** 2 + Math.cos(lat * rad) * Math.cos(y * rad) * Math.sin(((x - lon) * rad) / 2) ** 2,
      d = 12742 * Math.asin(Math.sqrt(a));
    if (d < bd) {
      bd = d;
      best = r;
    }
  }
  HI.lastD = best ? bd : null;
  return best;
}
function hiFirstPt(gpx) {
  const m = gpx.match(/<trkpt\s[^>]*>/);
  if (!m) return null;
  const t = hiAttrs(m[0]),
    la = hiNum(t.lat),
    lo = hiNum(t.lon);
  return la == null || lo == null ? null : [la, lo];
}

/* lista treningów → grupy (klucz = ośrodek, "n:nazwa" nierozpoznana nazwa albo "d:data" dzień bez nazwy), każda z mapą dni.
   Kolejność rozpoznawania: nazwa z Ski Tracks → trasa GPS (nazwa lub jej brak) → OpenStreetMap (hiSearchNames) → sąsiednie dni (hiInferDays) → ręcznie */
async function hiBuild(work, gpxOf) {
  const G = new Map(),
    towns = new Map();
  for (const w of work) {
    let id = null,
      key,
      label,
      via = "",
      hint = "",
      sug = null,
      nu = null,
      pt = null,
      cc = "";
    if (w.town !== undefined) {
      /* baza .db: sam zapisuje się tylko dzień, w którym GPS i nazwa miejscowości wskazują ten sam ośrodek */
      const r = w.pt && hiNearest(w.pt[0], w.pt[1]),
        near = !!r && HI.lastD <= HI.gpsKm;
      if (near && (await hiTownOk(w, r, towns))) {
        id = r.id;
        via = "GPS i nazwa";
      }
      sug = id || !near ? null : r.id;
      pt = w.pt;
      if (!id && pt) {
        const far = hiNearest(pt[0], pt[1], 150);
        cc = w.cc || (far ? String(far.c).split(",")[0] : "");
      }
      key = id || "v:" + (sug || "") + ":" + hiNorm(w.town) + ":" + (w.pt || []).map(x => Math.round(x * 20)).join(","); // różne miejsca startu = osobne potwierdzenia
      label = w.town || "Bez nazwy miejsca";
    } else if (w.name) {
      const r = hiMatchName(w.name);
      if (r) id = r.id;
      key = id || "n:" + hiNorm(w.name);
      label = w.name;
    } else {
      let r = null;
      if (w.route && gpxOf) {
        try {
          const pt = hiFirstPt((await gpxOf(w.route)) || "");
          if (pt) {
            r = hiNearest(pt[0], pt[1]);
            if (!r) {
              const q = hiNearest(pt[0], pt[1], 150);
              if (q) hint = q.n + " (~" + Math.round(HI.lastD) + " km)";
            }
          }
        } catch (e) {}
      }
      if (r) {
        id = r.id;
        via = "trasa GPS";
      }
      key = id || "d:" + w.date;
      label = "Bez nazwy miejsca"; // dni bez nazwy: osobny wiersz na każdy dzień
    }
    let g = G.get(key);
    if (!g) G.set(key, (g = { key, label, id, sug, nu, pt, cc, days: new Map(), hint, routes: [] }));
    if (!id && w.route && g.routes.length < 8) g.routes.push(w.route);
    const d = g.days.get(w.date);
    if (d) {
      d.km += w.km;
      d.vm = Math.max(d.vm || 0, w.vm || 0) || null;
      if (via) d.via = via;
      if (w.cid) d.cid = w.cid;
    } else g.days.set(w.date, Object.assign({ km: w.km, vm: w.vm }, via ? { via } : null, w.cid ? { cid: w.cid } : null));
  }
  const gs = [...G.values()];
  /* pozostałe importy plików (GPX, Apple Health): punkt startu z trasy, żeby dzień bez ośrodka też dało się dodać */
  if (gpxOf)
    for (const g of gs) {
      if (g.pt || g.id || !g.routes.length) continue;
      try {
        g.pt = hiFirstPt((await gpxOf(g.routes[0])) || "");
      } catch (e) {}
    }
  if (gpxOf) for (const g of gs) if (!g.id && g.key.startsWith("n:")) await hiByGps(g, gpxOf);
  return gs;
}
/* nazwa nieznana w bazie (np. „St Moritz Dorf”): pierwszy punkt trasy z każdego dnia → najbliższy ośrodek, wygrywa większość dni (jeden dzień „obok” nie zmienia wyniku) */
async function hiByGps(g, gpxOf) {
  const votes = new Map();
  for (const path of g.routes) {
    try {
      const pt = hiFirstPt((await gpxOf(path)) || ""),
        r = pt && hiNearest(pt[0], pt[1], 30);
      if (r) votes.set(r.id, (votes.get(r.id) || 0) + 1);
    } catch (e) {}
  }
  let best = null,
    bn = 0;
  votes.forEach((n, id) => {
    if (n > bn) {
      bn = n;
      best = id;
    }
  });
  if (best) {
    g.id = best;
    g.via = "trasa GPS";
  }
}
/* dzień bez nazwy i bez trasy: bierze ośrodek z sąsiednich dni (ten sam dzień, potem ±1, ±2), ale tylko gdy nie ma wątpliwości */
const hiIso = n => new Date(n * 864e5).toISOString().slice(0, 10);
function hiInferDays() {
  const at = new Map();
  HI.G.forEach(g => {
    if (g.id) g.days.forEach((x, t) => at.set(t, g.id));
  });
  HI.G.forEach(g => {
    if (g.id || !g.key.startsWith("d:")) return;
    const n = hiDn([...g.days.keys()][0]),
      ids = new Set();
    for (const k of [0, 1, 2]) {
      [at.get(hiIso(n - k)), at.get(hiIso(n + k))].forEach(i => {
        if (i) ids.add(i);
      });
      if (ids.size) break;
    }
    if (ids.size === 1) {
      g.id = [...ids][0];
      g.via = "sąsiednie dni";
    }
  });
}

/* nierozpoznane nazwy: wyszukanie w OpenStreetMap (Nominatim, jak przy zgłaszaniu brakującego miejsca) i najbliższy ośrodek z bazy; wysyłana jest tylko sama nazwa, max 1 zapytanie/s */
async function hiSearchNames(say) {
  const todo = HI.G.filter(g => !g.id && g.key.startsWith("n:") && g.key.length > 2);
  for (let i = 0; i < todo.length; i++) {
    const g = todo[i];
    if (say) say(`Szukam nazw w OpenStreetMap… ${i + 1}/${todo.length}`);
    try {
      const r = await fetch("https://nominatim.openstreetmap.org/search?format=jsonv2&limit=3&accept-language=en&q=" + encodeURIComponent(g.label)),
        j = await r.json();
      for (const x of Array.isArray(j) ? j : []) {
        const rs = hiNearest(+x.lat, +x.lon);
        if (rs) {
          g.id = rs.id;
          g.via = "wyszukiwanie nazwy";
          break;
        }
      }
    } catch (e) {}
    if (i < todo.length - 1) await new Promise(res => setTimeout(res, 1100));
  }
}

/* dni jednego ośrodka → wizyty: przerwa do 3 dni to ten sam wyjazd; dłuższa w tym samym miesiącu domyślnie też, ale z pytaniem (HI.split = „osobne”); inny miesiąc = nowa wizyta */
const hiDn = s => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 864e5;
function hiVisits(days, id) {
  const ds = [...days.keys()].sort(),
    out = [];
  let cur = null,
    prev = null;
  for (const t of ds) {
    let nw = !cur;
    if (cur && hiDn(t) - hiDn(prev) > HI.gap) {
      if (prev.slice(0, 7) !== t.slice(0, 7)) nw = true;
      else {
        const k = id + "|" + t;
        cur.ask.push({ k, a: prev, b: t });
        nw = HI.split.has(k);
        if (nw) {
          const q = cur.ask.pop();
          cur = { y: t.slice(0, 4), m: t.slice(5, 7), dl: [], ask: [q] };
          out.push(cur);
          nw = false;
        }
      }
    }
    if (nw) {
      cur = { y: t.slice(0, 4), m: t.slice(5, 7), dl: [], ask: [] };
      out.push(cur);
    }
    const x = days.get(t);
    cur.dl.push({ t, km: Math.round(x.km * 10) / 10, vm: x.vm == null ? null : Math.round(x.vm * 10) / 10 });
    prev = t;
  }
  out.forEach(v => hiSum(v));
  return out;
}
function hiSum(v) {
  v.d = v.dl.length;
  v.km = Math.round(v.dl.reduce((a, x) => a + x.km, 0) * 10) / 10;
  v.vm = v.dl.reduce((a, x) => Math.max(a, x.vm || 0), 0) || null;
  return v;
}
function hiPlaces() {
  const by = new Map();
  HI.G.forEach(g => {
    if (!g.id) return;
    let p = by.get(g.id);
    if (!p) by.set(g.id, (p = { id: g.id, days: new Map(), notes: [], gps: [] }));
    const ds = [...g.days.keys()].sort();
    if (g.via) p.notes.push(g.key[0] === "d" ? `${hiDm(ds[0])}.${ds[0].slice(0, 4)} bez nazwy (${g.via})` : `„${g.label}” (${g.via})`);
    g.days.forEach((y, t) => {
      const x = y.cid && HI.C.has(y.cid) ? Object.assign({}, y, hiPick(HI.C.get(y.cid))) : y;
      if (x.via && !g.via) p.gps.push(t);
      const d = p.days.get(t);
      if (d) {
        d.km += x.km;
        d.vm = Math.max(d.vm || 0, x.vm || 0) || null;
      } else p.days.set(t, { km: x.km, vm: x.vm });
    });
  });
  return [...by.values()]
    .map(p => {
      if (p.gps.length) p.notes.push(`bez nazwy ${p.gps.sort().map(hiDm).join(", ")} (trasa GPS)`);
      p.visits = hiVisits(p.days, p.id);
      p.on = !HI.off.has(p.id);
      return p;
    })
    .sort((a, b) => (byIdW[a.id].n || "").localeCompare(byIdW[b.id].n || ""));
}

/* zapis do wVisits. Każdy import ma numer `b` (czas) na swoich dniach, więc można go usunąć.
   Pomijane: dzień już wpisany w tym miejscu oraz identyczny (data i km) gdziekolwiek. `w` = stan miejsca sprzed importu. */
function hiApply(places) {
  const b = Date.now(),
    same = new Set();
  Object.values(wVisits).forEach(e => (e.stays || []).forEach(s => (s.dl || []).forEach(x => same.add(x.t + "|" + x.km))));
  let np = 0,
    nv = 0,
    nd = 0,
    dup = 0;
  places.forEach(p => {
    if (!p.on) return;
    const old = wVisits[p.id],
      was = old ? (old.s === "p" ? "p" : "") : "n",
      have = new Set();
    ((old && old.stays) || []).forEach(s => (s.dl || []).forEach(x => have.add(x.t)));
    let first = true;
    p.visits.forEach(v => {
      const dl = v.dl.filter(x => !have.has(x.t) && !same.has(x.t + "|" + x.km)).map(x => Object.assign({}, x, { b })); /* pole `ask` nie trafia do zapisu */
      dup += v.dl.length - dl.length;
      if (!dl.length) return;
      const e = wVisits[p.id] || (wVisits[p.id] = newEntry("v"));
      e.s = "v";
      if (!Array.isArray(e.stays)) e.stays = [];
      if (first && was) dl[0].w = was;
      const nvis = hiSum({ y: dl[0].t.slice(0, 4), m: dl[0].t.slice(5, 7), dl }),
        man = e.stays.find(s => !s.dl && String(s.y) === nvis.y && (!s.m || s.m === nvis.m));
      if (man) {
        man.pre = Object.assign({}, man);
        Object.assign(man, { y: nvis.y, m: nvis.m, d: nvis.d, km: nvis.km, vm: nvis.vm, dl });
      } else e.stays.push(nvis);
      e.stays = sortStays(e.stays);
      if (first) np++;
      first = false;
      nv++;
      nd += dl.length;
    });
  });
  if (nd) {
    scheduleSave();
    renderAll();
  }
  return { b, np, nv, nd, dup };
}

/* lista zapisanych importów (z dni w wVisits); b = 0: dni sprzed numerowania */
function hiBatches() {
  const M = new Map();
  Object.entries(wVisits).forEach(([id, e]) =>
    (e.stays || []).forEach(s =>
      (s.dl || []).forEach(x => {
        const k = x.b || 0;
        if (!M.has(k)) M.set(k, { b: k, days: 0, places: new Set() });
        M.get(k).days++;
        M.get(k).places.add(id);
      })
    )
  );
  return [...M.values()].sort((a, b) => b.b - a.b);
}
function hiRemove(b) {
  Object.entries(wVisits).forEach(([id, e]) => {
    let hit = false,
      was = "";
    const stays = (e.stays || []).flatMap(s => {
      const keep = (s.dl || []).filter(x => (x.b || 0) !== b);
      if (!s.dl || keep.length === s.dl.length) return [s];
      hit = true;
      s.dl.forEach(x => {
        if ((x.b || 0) === b && x.w) was = x.w;
      });
      if (keep.length) return [hiSum(Object.assign(s, { dl: keep }))];
      return s.pre ? [s.pre] : [];
    });
    if (!hit) return;
    e.stays = sortStays(stays);
    const next = stays.find(s => s.dl);
    if (next) {
      if (was) next.dl[0].w = was;
    } else if (!stays.length && (was || !b)) {
      if (was === "p") e.s = "p";
      else if (!e.n && !e.r && !e.t && !e.pr && !Object.keys(e.done || {}).length) delete wVisits[id];
    }
  });
  scheduleSave();
  renderAll();
  skdPrune();
}
function hiLog() {
  const box = $("hilog");
  if (!box) return;
  const L = hiBatches(),
    when = b =>
      b
        ? new Date(b).toLocaleString("pl-PL", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })
        : tr("Wcześniejsze importy");
  box.innerHTML = L.length
    ? `<div class="sect"><div class="sh"><b>Twoje importy</b></div>${L.map(
        x =>
          `<div class="hilg"><span><b>${when(x.b)}</b><span class="small"> ${x.days} ${plur(x.days, "dzień", "dni", "dni")} · ${x.places.size} ${plur(x.places.size, "ośrodek", "ośrodki", "ośrodków")}</span></span><span class="hiopts"><button type="button" class="btn sm" data-e="${x.b}">Edytuj</button><button type="button" class="btn sm" data-b="${x.b}">Usuń</button></span></div>`
      ).join("")}</div>`
    : "";
  box.querySelectorAll("button[data-e]").forEach(btn => (btn.onclick = () => hiEdit(+btn.dataset.e)));
  box.querySelectorAll("button[data-b]").forEach(
    btn =>
      (btn.onclick = async () => {
        const ok = await dlgBox(tr("Usunąć ten import? Znikną dni, które dodał. Wpisy ręczne zostają."), [
          { t: tr("Anuluj"), v: false },
          { t: tr("Usuń"), v: true, pri: true }
        ]);
        if (!ok) return;
        hiRemove(+btn.dataset.b);
        hiLog();
        toast(tr("Import usunięty ✓"));
      })
  );
}

/* ---------- ekran importu ---------- */
const hiF = (n, d) => (Math.round(n * (d === 0 ? 1 : 10)) / (d === 0 ? 1 : 10)).toString().replace(".", ",");
const hiDm = t => t.slice(8, 10) + "." + t.slice(5, 7);
function hiRange(v) {
  const a = v.dl[0].t,
    b = v.dl[v.dl.length - 1].t;
  return a === b ? hiDm(a) + "." + a.slice(0, 4) : hiDm(a) + "–" + hiDm(b) + "." + b.slice(0, 4);
}
const hiSumTxt = v => `${v.d} ${plur(v.d, "dzień", "dni", "dni")} · ${hiF(v.km)} km${v.vm ? " · max " + hiF(v.vm) + " km/h" : ""}`;
function hiDays(v) {
  return v.dl
    .map(x => `<div class="hid"><span>${hiDm(x.t)}.${x.t.slice(0, 4)}</span><span>${hiF(x.km)} km${x.vm ? " · max " + hiF(x.vm) + " km/h" : ""}</span></div>`)
    .join("");
}
/* dni w podglądzie importu: ta sama cienka linijka co w karcie ośrodka, na końcu czy będą zjazdy */
const hiImpDays = v =>
    v.dl
      .slice()
      .reverse()
      .map(x => {
        const on = HI.pts && HI.pts.has(x.t);
        return `<div class="skdn imp"><b>${hiDm(x.t)}.${x.t.slice(2, 4)}</b><em class="${on ? "on" : ""}">${tr(on ? "zjazdy" : "same sumy")}</em><b>${skdNum(x.km)} km</b><b>${x.vm ? Math.round(x.vm) + " km/h" : ""}</b><i></i></div>`;
      })
      .join(""),
  hiHave = (id, t) => ((wVisits[id] || {}).stays || []).some(s => (s.dl || []).some(x => x.t === t));
/* rozwijane podsumowanie wizyty pod wierszem wizyty w karcie ośrodka (11-sheet.js) */
const hiOwn = st => ({
  d: +st.d > 0 ? +st.d : st.dl.length,
  km: +st.km || 0,
  vm: +st.vm || null
}); /* sumy wizyty z importu są edytowalne (st.d/km/vm); lista dni z `dl` zostaje surowym szczegółem */
function hiStayDet(st, rng, ix) {
  return st && st.dl && st.dl.length
    ? `<div class="hidet"${ix == null ? "" : ` data-i="${ix}"`}><button type="button" class="hisum" onclick="this.parentNode.classList.toggle('open')">${rng ? hiRange(st) + " · " : ""}<span class="hist">${hiSumTxt(hiOwn(st))}</span> <span class="hic">▾</span></button><div class="hidl">${hiDays(st)}</div></div>`
    : "";
}

const hiAndroid = () => /Android/i.test(navigator.userAgent);
/* pytania przed dodaniem: dni z kilkoma różnymi zapisami */
function hiConflicts() {
  const L = [...HI.C.values()].sort((a, b) => a.date.localeCompare(b.date));
  if (!L.length) return "";
  const btn = (c, v, txt) => `<button type="button" class="hiopt${c.pick === v ? " on" : ""}" data-c="${esc(c.cid)}" data-v="${v}">${txt}</button>`;
  return `<div class="sect"><div class="sh"><b>Dni z kilkoma zapisami (${L.length})</b></div><div class="small">Tego dnia jest kilka nagrań. Już wybraliśmy; zmień tylko, gdy coś się nie zgadza.</div>${L.length > 1 ? `<div class="hiall"><button type="button" class="btn sm" data-all="m">Wszystkie: zsumuj</button><button type="button" class="btn sm" data-all="1">Wszystkie: tylko największy</button></div>` : ""}${L.map(
    c => {
      const sum = c.alts.reduce((a, x) => a + x.km, 0);
      return `<div class="hiun"><div><b>${hiDm(c.date)}.${c.date.slice(0, 4)}</b>${c.name ? ` <span class="small">${esc(c.name)}</span>` : ""}</div><div class="hiopts">${btn(c, "m", `<b>Zsumuj</b> ${hiF(sum)} km`)}${c.alts.map((x, i) => btn(c, i, `<b>${hiF(x.km)} km</b> ${esc([x.hm, x.src].filter(Boolean).join(" · "))}`)).join("")}</div></div>`;
    }
  ).join("")}</div>`;
}
const hiAsk = p =>
  p.visits
    .flatMap(v => v.ask || [])
    .map(
      q =>
        `<div class="hiq"><span>${tr("Przerwa")} ${hiDm(q.a)} → ${hiDm(q.b)}</span><span class="hiopts"><button type="button" class="hiopt${HI.split.has(q.k) ? "" : " on"}" data-q="${esc(q.k)}" data-v="0">Jeden wyjazd</button><button type="button" class="hiopt${HI.split.has(q.k) ? " on" : ""}" data-q="${esc(q.k)}" data-v="1">Osobne</button></span></div>`
    )
    .join("");
function openHealthImport() {
  HI.G = [];
  HI.off = new Set();
  HI.C = new Map();
  HI.split = new Set();
  const an = hiAndroid();
  ovBox().innerHTML = `<div class="card"><h3>Import danych</h3>
    <div class="small">${an ? "Wybierz pliki GPX z dni na nartach (Ski Tracks, Slopes, zegarek lub Strava: opcja eksportu GPX), możesz zaznaczyć wiele naraz albo wskazać ZIP z nimi. Działa też plik bazy .db z trackera. Pliki są czytane tylko na tym urządzeniu. Aplikacja liczy ośrodek, dni, kilometry zjazdów i maksymalną prędkość." : "Wybierz plik export.zip (Zdrowie → zdjęcie profilu → „Eksportuj wszystkie dane zdrowotne”) albo wypakowany export.xml. Możesz też wybrać pliki GPX albo plik bazy .db z trackera. Plik jest czytany tylko na tym urządzeniu i nigdzie nie jest wysyłany (poza nazwami ośrodków, których nie rozpozna: te wyszuka w OpenStreetMap). Aplikacja bierze tylko treningi narciarskie: gdzie byłeś, ile dni i kilometrów oraz maksymalną prędkość."}</div>
    <label class="btn pri hifb"><input type="file" id="hifile" multiple>${tr("Wybierz plik")}</label>
    <div class="small" id="histat"></div><div id="hires"></div><div id="hilog"></div>
    <div style="margin-top:10px"><button class="btn" id="hiclose" style="width:100%">Zamknij</button></div></div>`;
  $("hiclose").onclick = closeAccount;
  hiLog();
  $("hifile").onchange = e => {
    $("hifile").parentNode.classList.remove("pri"); // dalej głównym przyciskiem jest „Dodaj”
    const f = [...(e.target.files || [])];
    if (f.length) hiRun(f);
  };
}
async function hiRun(files) {
  if (HI.busy) return;
  HI.busy = true;
  HI.pts = new Map();
  const st = $("histat"),
    say = t => {
      if (st) st.textContent = t;
    };
  try {
    const work = [],
      gpx = new Map(),
      pts = new Map();
    let health = null;
    say("Czytam plik…");
    for (const file of files) {
      const isZip = /\.zip$/i.test(file.name) || file.type === "application/zip";
      if (/\.db$/i.test(file.name)) {
        work.push(...hiDbRead(await file.arrayBuffer(), pts));
        continue;
      }
      if (/\.gpx$/i.test(file.name)) {
        gpx.set(file.name, () => file.text());
        continue;
      }
      if (isZip) {
        const zip = await hiZipIndex(file),
          xml = zip.filter(z => /\.xml$/i.test(z.name) && !/cda/i.test(z.name)).sort((a, b) => b.us - a.us)[0],
          gs = zip.filter(z => /\.gpx$/i.test(z.name));
        if (!xml) {
          if (!gs.length) throw new Error("W ZIP nie ma pliku export.xml ani plików GPX.");
          gs.forEach(z => gpx.set(z.name, () => hiZipText(file, z)));
          continue;
        }
        const rt = new Map(gs.map(z => [z.name.split("/").pop(), z]));
        health = async path => {
          const en = rt.get(String(path).split("/").pop());
          return en ? hiZipText(file, en) : "";
        };
        await hiScanXml(
          await hiZipStream(file, xml),
          b => {
            const w = hiParseWorkout(b);
            if (w) work.push(w);
          },
          n => say("Czytam treningi… " + Math.min(99, Math.round((n / Math.max(1, xml.us)) * 100)) + "%")
        );
      } else
        await hiScanXml(
          file.stream(),
          b => {
            const w = hiParseWorkout(b);
            if (w) work.push(w);
          },
          n => say("Czytam treningi… " + Math.min(99, Math.round((n / Math.max(1, file.size)) * 100)) + "%")
        );
    }
    let k = 0;
    for (const [name, read] of gpx) {
      say("Czytam treningi… " + ++k + "/" + gpx.size);
      const w = hiGpxWorkout(await read(), name);
      if (w) work.push(w);
    }
    const dbPt = ([la, lo]) => `<trkpt lat="${la}" lon="${lo}">`,
      gpxOf =
        health || gpx.size || pts.size
          ? async path => (pts.has(path) ? dbPt(pts.get(path)) : gpx.has(path) ? gpx.get(path)() : health ? health(path) : "")
          : null;
    /* export.zip: trasy treningów leżą w osobnych plikach, czytamy je po jednym dopiero przy liczeniu zjazdów */
    if (health)
      work.forEach(w => w.route && !gpx.has(w.route) && !pts.has(w.route) && hiAddPts(w.date, { load: async () => hiTrace(hiGpxPts(await health(w.route))) }));
    const raw = work.length,
      list = hiDedup(work);
    if (!list.length) {
      say("Nie znalazłem treningów narciarskich w tym pliku.");
      HI.busy = false;
      return;
    }
    const used = list.reduce((a, w) => a + (w.cid ? HI.C.get(w.cid).alts.length : 1), 0);
    say("Dopasowuję ośrodki…");
    HI.G = await hiBuild(list, gpxOf);
    HI.runs = new Set(list.filter(w => w.runs === 0).map(w => w.date));
    HI.off = new Set();
    HI.split = new Set();
    await hiSearchNames(say);
    hiInferDays();
    /* co zostało bez ośrodka, dostanie nowe miejsce; domyślnie nie tylko przy 0 zjazdów i braku ośrodka w pobliżu (np. jazda autem) */
    HI.G.forEach(g => {
      if (g.id || !g.pt) return;
      const near = hiNearest(g.pt[0], g.pt[1], HI.gpsKm),
        far = hiNearest(g.pt[0], g.pt[1], 20000);
      g.nu = {
        name: g.label === "Bez nazwy miejsca" ? "" : g.label,
        cc: g.cc || (far ? String(far.c).split(",")[0] : ""),
        on: !!near || ![...g.days.keys()].every(d => HI.runs.has(d))
      };
    });
    /* dni bez pewnego ośrodka: pytamy „Gdzie to było?”, z góry zaznaczona podpowiedź */
    HI.G.forEach(g => {
      if (g.id) return;
      g.q = true;
      if (!g.sug) return;
      g.id = g.sug;
      if (g.nu) g.nu.on = false;
    });
    say(
      `Znaleziono ${used} ${plur(used, "trening", "treningi", "treningów")} narciarskich` +
        (raw > used ? ` (pominięto ${raw - used} zdublowanych lub pustych wpisów).` : ".")
    );
    hiRender();
  } catch (e) {
    say("Nie udało się odczytać pliku: " + ((e && e.message) || e));
  }
  HI.busy = false;
}
/* „Gdzie to było?”: pole z podpowiedziami zamiast listy wszystkich ośrodków */
const hiKey = s =>
  hiNorm(
    String(s || "")
      .replace(/ł/g, "l")
      .replace(/Ł/g, "L")
  );
const hiPickTxt = g => (g.id && byIdW[g.id] ? (g.id === g.sug ? "✓ " : "") + byIdW[g.id].n : g.nu && g.nu.on ? tr("Nowe miejsce") : tr("Nie dodawaj tych dni"));
function hiFind(q) {
  return WINTER.R.map(r => {
    const ks = [r.n, r.full, r.l].map(hiKey).filter(Boolean),
      s = ks.some(k => k.startsWith(q)) ? 3 : ks.some(k => (" " + k).includes(" " + q)) ? 2 : ks.some(k => k.includes(q)) ? 1 : 0;
    return { r, s };
  })
    .filter(x => x.s)
    .sort((a, b) => b.s - a.s || a.r.n.localeCompare(b.r.n))
    .slice(0, 8)
    .map(x => x.r);
}
function hiPicker(inp) {
  const g = HI.G.find(x => x.key === inp.dataset.k),
    list = inp.nextElementSibling;
  const show = () => {
    const txt = inp.value.trim(),
      q = hiKey(txt),
      o = (v, label, cls) => `<button type="button" class="hiit${cls || ""}" data-v="${esc(v)}">${label}</button>`,
      res = (r, mark) => o(r.id, `${mark || ""}${esc(r.n)} <span class="small">${esc(r.c)}</span>`);
    let h = "";
    if (q) {
      const f = hiFind(q);
      h = f.map(r => res(r)).join("");
      if (g.nu && !f.some(r => hiKey(r.n) === q)) h += o("+", `＋ ${tr("Dodaj nowe miejsce:")} <b>${esc(txt)}</b>`, " new");
      else if (!f.length) h = `<div class="small hiit">${tr("Nie ma takiego ośrodka w bazie")}</div>`;
    } else {
      if (g.sug && byIdW[g.sug]) h += res(byIdW[g.sug], "✓ ");
      if (g.nu) h += o("+", "＋ " + tr("Dodaj jako nowe miejsce"), " new");
      h += o("", tr("Nie dodawaj tych dni")) + `<div class="small hiit">${tr("Zacznij pisać, żeby znaleźć inny ośrodek")}</div>`;
    }
    list.innerHTML = h;
  };
  inp.onfocus = () => {
    inp.placeholder = inp.value;
    inp.value = "";
    show();
  };
  inp.oninput = show;
  inp.onblur = () => {
    list.innerHTML = "";
    inp.value = hiPickTxt(g);
  };
  list.onmousedown = e => e.preventDefault(); // wybór nie zabiera fokusu przed kliknięciem
  list.onclick = e => {
    const b = e.target.closest("button[data-v]");
    if (!b) return;
    const v = b.dataset.v,
      txt = inp.value.trim();
    g.id = v && v !== "+" ? v : null;
    if (g.nu) {
      g.nu.on = v === "+";
      if (v === "+" && txt) g.nu.name = txt;
    }
    inp.blur();
    hiRender();
  };
}
function hiRender() {
  const box = $("hires");
  if (!box) return;
  const places = hiPlaces(),
    free = HI.G.filter(g => !g.id),
    ask = HI.G.filter(g => g.q).sort((a, b) => [...a.days.keys()].sort()[0].localeCompare([...b.days.keys()].sort()[0])),
    askRow = g => {
      const ds = [...g.days.keys()].sort(),
        km = ds.reduce((a, t) => a + g.days.get(t).km, 0);
      return `<div class="hiun"><div><b>${ds.map(t => hiDm(t) + "." + t.slice(0, 4)).join(", ")}</b> <span class="small">${hiF(km)} km${g.label === "Bez nazwy miejsca" ? "" : " · " + esc(g.label)}</span></div>${!g.sug && g.hint ? `<div class="small">${tr("Najbliższy ośrodek w bazie:")} ${esc(g.hint)}</div>` : ""}<div class="hipick"><input type="text" class="lin hiq2" data-k="${esc(g.key)}" value="${esc(hiPickTxt(g))}" autocomplete="off" autocorrect="off" spellcheck="false"><div class="hilist"></div></div>${
        !g.id && g.nu && g.nu.on
          ? `<input class="lin hinuname" data-k="${esc(g.key)}" value="${esc(g.nu.name)}" placeholder="Nazwa nowego miejsca" maxlength="60">`
          : ""
      }</div>`;
    };
  const on = places.filter(p => p.on),
    tv = on.reduce((a, p) => a + p.visits.length, 0),
    td = on.reduce((a, p) => a + p.days.size, 0),
    days = on.flatMap(p => [...p.days.keys()].map(t => [p.id, t])),
    full = days.filter(([, t]) => HI.pts && HI.pts.has(t)),
    olds = full.filter(([id, t]) => hiHave(id, t)).length;
  box.innerHTML =
    (td
      ? `<div class="hitop"><b>${td} ${tr(plur(td, "dzień", "dni", "dni"))}</b><span>${tr("ze zjazdami:")} ${full.length}, ${tr("same sumy:")} ${td - full.length}</span></div>`
      : "") +
    hiConflicts() +
    (ask.length
      ? `<div class="sect"><div class="sh"><b>Gdzie to było?</b></div><div class="small">Wybraliśmy już to, co najbardziej pasuje. Jeśli nie wiesz, zostaw bez zmian i naciśnij „Dodaj do mapy” na dole.</div>${ask.map(askRow).join("")}</div>`
      : "") +
    `<div class="sect"><div class="sh"><b>Ośrodki (${places.length})</b></div>${
      places
        .map(p => {
          const r = byIdW[p.id],
            km = p.visits.reduce((a, v) => a + v.km, 0),
            vm = p.visits.reduce((a, v) => Math.max(a, v.vm || 0), 0);
          return `<div class="hipl"><label class="hihead"><input type="checkbox" class="hion" data-id="${esc(p.id)}" ${p.on ? "checked" : ""}><span><b>${esc(r.n)}</b><span class="small"> ${esc(r.c)} · ${p.visits.length} ${plur(p.visits.length, "wizyta", "wizyty", "wizyt")} · ${p.days.size} ${plur(p.days.size, "dzień", "dni", "dni")} · ${hiF(km)} km${vm ? " · max " + hiF(vm) + " km/h" : ""}</span></span></label>${p.notes && p.notes.length ? `<div class="small" style="margin:2px 0 4px 26px">Dopasowane automatycznie: ${p.notes.map(esc).join("; ")}. Jeśli to pomyłka, odznacz.</div>` : ""}${hiAsk(p)}${p.visits
            .slice()
            .reverse()
            .map(
              v =>
                `<div class="hidet"><button type="button" class="hisum" onclick="this.parentNode.classList.toggle('open')">${hiRange(v)} · ${hiSumTxt(v)} <span class="hic">▾</span></button><div class="hidl">${hiImpDays(v)}</div></div>`
            )
            .join("")}</div>`;
        })
        .join("") || '<div class="small">Brak rozpoznanych ośrodków.</div>'
    }</div>` +
    (olds
      ? `<label class="hiold"><input type="checkbox" id="hiold" ${HI.old === false ? "" : "checked"}><span><b>${tr("Dołóż zjazdy do dni, które już masz:")} ${olds}</b><small>${tr("Kilometry i prędkość zostają Twoje")}</small></span></label>`
      : "") +
    `<button class="btn pri" id="hiadd" style="width:100%;margin-top:6px" ${tv || free.some(g => g.nu && g.nu.on) ? "" : "disabled"}>Dodaj do mapy (${on.length} ${plur(on.length, "ośrodek", "ośrodki", "ośrodków")}, ${tv} ${plur(tv, "wizyta", "wizyty", "wizyt")}, ${td} ${plur(td, "dzień", "dni", "dni")})${free.some(g => g.nu && g.nu.on) ? " + " + free.reduce((a, g) => a + (g.nu && g.nu.on ? g.days.size : 0), 0) + " " + tr("dni w nowych miejscach") : ""}</button><div class="small" style="margin-top:4px">Powtórzone dni są pomijane, a wizyta wpisana ręcznie w tym samym miesiącu zostanie uzupełniona danymi z importu.</div>`;
  box.querySelectorAll(".hiq2").forEach(hiPicker);
  box.querySelectorAll(".hinuname").forEach(i => (i.oninput = () => (HI.G.find(x => x.key === i.dataset.k).nu.name = i.value)));
  box.querySelectorAll(".hion").forEach(
    c =>
      (c.onchange = () => {
        if (c.checked) HI.off.delete(c.dataset.id);
        else HI.off.add(c.dataset.id);
        hiRender();
      })
  );
  box.querySelectorAll(".hiopt[data-c]").forEach(
    b =>
      (b.onclick = () => {
        const c = HI.C.get(b.dataset.c);
        if (c) {
          c.pick = b.dataset.v === "m" ? "m" : +b.dataset.v;
          hiRender();
        }
      })
  );
  box.querySelectorAll(".hiall button").forEach(
    b =>
      (b.onclick = () => {
        HI.C.forEach(c => {
          c.pick = b.dataset.all === "m" ? "m" : c.alts.reduce((m, x, i) => (x.km > c.alts[m].km ? i : m), 0);
        });
        hiRender();
      })
  );
  box.querySelectorAll(".hiopt[data-q]").forEach(
    b =>
      (b.onclick = () => {
        if (b.dataset.v === "1") HI.split.add(b.dataset.q);
        else HI.split.delete(b.dataset.q);
        hiRender();
      })
  );
  if ($("hiold")) $("hiold").onchange = e => (HI.old = e.target.checked);
  const add = $("hiadd");
  if (add)
    add.onclick = async () => {
      add.disabled = true;
      const fail = HI.G.some(g => !g.id && g.nu && g.nu.on) ? await hiNewPlaces() : "";
      const places = hiPlaces(),
        had = new Set();
      Object.entries(wVisits).forEach(([id, e]) => (e.stays || []).forEach(s => (s.dl || []).forEach(x => had.add(id + "|" + x.t))));
      const old = HI.old !== false;
      const r = hiApply(places);
      if (fail) {
        hiRender();
        $("histat").textContent = "Nie wszystkie nowe miejsca się dodały: " + fail;
        return;
      }
      closeAccount();
      const job = { back: [] };
      hiRuns(places, old, had, job);
      const skip = r.dup ? ` · ${tr("pominięto powtórzone dni:")} ${r.dup}` : "";
      if (!r.nd) return toast(tr("Te dni są już dodane, nic się nie zmieniło") + skip);
      toastUndo(
        `Dodano ${r.nv} ${plur(r.nv, "wizytę", "wizyty", "wizyt")} (${r.nd} ${plur(r.nd, "dzień", "dni", "dni")}) w ${r.np} ${plur(r.np, "ośrodku", "ośrodkach", "ośrodkach")} ✓` +
          skip,
        () => {
          hiRunsBack(job);
          hiRemove(r.b);
        }
      );
    };
}
