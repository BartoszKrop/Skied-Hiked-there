/* === import bazy .db z trackera na Androidzie (tabele SkiInfos + MapRoutes): mały czytnik SQLite, tylko odczyt, plik nie opuszcza urządzenia === */
function hiSqlite(buf) {
  const u = new Uint8Array(buf),
    dv = new DataView(buf),
    txt = new TextDecoder();
  if (txt.decode(u.subarray(0, 15)) !== "SQLite format 3") throw new Error("To nie jest baza SQLite.");
  const ps = dv.getUint16(16) === 1 ? 65536 : dv.getUint16(16),
    U = ps - u[20];
  const varint = p => {
    let v = 0;
    for (let i = 0; i < 8; i++) {
      v = v * 128 + (u[p] & 127);
      if (!(u[p++] & 128)) return [v, p];
    }
    return [v * 256 + u[p], p + 1];
  };
  const record = (b, rowid) => {
    const d = new DataView(b.buffer, b.byteOffset, b.byteLength),
      vi = p => {
        let v = 0;
        do v = v * 128 + (b[p] & 127);
        while (b[p++] & 128);
        return [v, p];
      };
    let [hl, h] = vi(0),
      p = hl;
    const out = [];
    while (h < hl) {
      let t;
      [t, h] = vi(h);
      let n = [0, 1, 2, 3, 4, 6, 8, 8, 0, 0][t];
      if (t >= 12) n = (t - 12 - (t % 2)) / 2;
      let v = null;
      if (t === 1) v = d.getInt8(p);
      else if (t === 2) v = d.getInt16(p);
      else if (t === 3) v = d.getInt8(p) * 65536 + d.getUint16(p + 1);
      else if (t === 4) v = d.getInt32(p);
      else if (t === 5) v = d.getInt16(p) * 4294967296 + d.getUint32(p + 2);
      else if (t === 6) v = d.getInt32(p) * 4294967296 + d.getUint32(p + 4);
      else if (t === 7) v = d.getFloat64(p);
      else if (t === 8 || t === 9) v = t - 8;
      else if (t >= 13 && t % 2) v = txt.decode(b.subarray(p, p + n));
      out.push(v);
      p += n;
    }
    out.rowid = rowid;
    return out;
  };
  const walk = (page, cb) => {
    const base = (page - 1) * ps,
      h = base + (page === 1 ? 100 : 0),
      type = u[h],
      n = dv.getUint16(h + 3),
      cells = h + (type === 5 ? 12 : 8);
    for (let i = 0; i < n; i++) {
      let p = base + dv.getUint16(cells + i * 2);
      if (type === 5) {
        walk(dv.getUint32(p), cb);
        continue;
      }
      let len, rowid;
      [len, p] = varint(p);
      [rowid, p] = varint(p);
      const X = U - 35,
        M = Math.floor(((U - 12) * 32) / 255) - 23,
        K = M + ((len - M) % (U - 4)),
        loc = len <= X ? len : K <= X ? K : M;
      let data = u.subarray(p, p + loc);
      if (loc < len) {
        const all = new Uint8Array(len);
        all.set(data);
        let got = loc,
          next = dv.getUint32(p + loc);
        while (next && got < len) {
          const o = (next - 1) * ps,
            k = Math.min(U - 4, len - got);
          all.set(u.subarray(o + 4, o + 4 + k), got);
          got += k;
          next = dv.getUint32(o);
        }
        data = all;
      }
      cb(record(data, rowid));
    }
    if (type === 5) walk(dv.getUint32(h + 8), cb);
  };
  const tables = {};
  walk(1, r => {
    if (r[0] === "table") tables[r[1]] = { root: r[3], sql: r[4] };
  });
  /* wiersze tabeli jako obiekty {kolumna: wartość}; INTEGER PRIMARY KEY leży w rowid */
  return (name, cb) => {
    const t = tables[name];
    if (!t) throw new Error("Nieznany format bazy (brak tabeli " + name + ").");
    const cols = t.sql
      .slice(t.sql.indexOf("(") + 1, t.sql.lastIndexOf(")"))
      .split(",")
      .map(c => c.trim())
      .filter(c => !/^(FOREIGN|PRIMARY|UNIQUE|CHECK|CONSTRAINT)\b/i.test(c))
      .map(c => ({ n: c.split(/\s+/)[0].replace(/['"`[\]]/g, ""), pk: /INTEGER\s+PRIMARY\s+KEY/i.test(c) }));
    walk(t.root, r => {
      const o = {};
      cols.forEach((c, i) => (o[c.n] = c.pk ? r.rowid : r[i]));
      cb(o);
    });
  };
}
/* jeden wiersz SkiInfos = jeden trening (jak plik GPX); pts: klucz trasy → pierwszy punkt śladu, z niego rozpoznaje się ośrodek */
function hiDbRead(buf, pts) {
  const rows = hiSqlite(buf),
    first = new Map(),
    all = new Map(),
    work = [],
    p2 = n => String(n).padStart(2, "0");
  let alt;
  rows("MapRoutes", r => {
    const f = first.get(r.SessionId);
    if (!f || r.Timestamp < f.Timestamp) first.set(r.SessionId, r);
    /* pełny ślad sesji; wysokość tylko gdy baza ją ma (inaczej liczy się z mapy terenu) */
    if (alt === undefined) alt = Object.keys(r).find(k => /^(alt|elev)/i.test(k)) || null;
    const s = +r.Timestamp,
      t = s > 1e11 ? s : s > 1e9 ? s * 1000 : r.SessionId + s;
    if (r.Latitude != null && r.Longitude != null && isFinite(t))
      (all.get(r.SessionId) || all.set(r.SessionId, []).get(r.SessionId)).push({
        la: r.Latitude,
        lo: r.Longitude,
        t,
        el: alt && r[alt] != null ? +r[alt] : null
      });
  });
  rows("SkiInfos", r => {
    const t = new Date(r.SessionId),
      f = first.get(r.SessionId),
      key = "db:" + r.SessionId;
    if (isNaN(t)) return;
    if (f) pts.set(key, [f.Latitude, f.Longitude]);
    work.push({
      date: t.getFullYear() + "-" + p2(t.getMonth() + 1) + "-" + p2(t.getDate()),
      km: (r.SkiDistance || 0) / 1000,
      vm: r.MaxSpeed > 0 && r.MaxSpeed <= HI.vmMax ? r.MaxSpeed : null,
      name: "",
      ...hiDbTown(r.SessionName),
      pt: f ? [f.Latitude, f.Longitude] : null,
      route: f ? key : "",
      s: r.SessionId,
      e: r.SessionId + (r.ActivityTime || 0),
      src: "",
      runs: r.NumOfRuns || 0,
      hm: p2(t.getHours()) + ":" + p2(t.getMinutes())
    });
  });
  work.forEach(w => {
    const P = all.get(w.s);
    if (P) hiAddPts(w.date, hiTrace(P.sort((a, b) => a.t - b.t)));
  });
  return work;
}
/* nazwa sesji „Miejscowość, AT, 09:15:09” → miejscowość i kraj; sama data → brak nazwy */
function hiDbTown(name) {
  const m = String(name || "").match(/^(.+), ([A-Z]{2}), \d\d?:\d\d/);
  return m ? { town: m[1].trim(), cc: m[2] } : { town: "", cc: "" };
}
/* czy miejscowość z nazwy sesji potwierdza ośrodek wskazany przez GPS: nazwa ośrodka albo miejscowość leżąca do HI.townKm od tego ośrodka */
async function hiTownOk(w, r, cache) {
  if (!w.town) return false;
  const q = " " + hiNorm(w.town) + " ";
  if ([r.n, r.full, r.l].some(x => (" " + hiNorm(x) + " ").includes(q))) return true;
  const k = w.town + "|" + w.cc;
  if (!cache.has(k)) {
    if (cache.size) await new Promise(res => setTimeout(res, 1100));
    let pt = null;
    try {
      const res = await fetch(
          "https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=" + w.cc.toLowerCase() + "&q=" + encodeURIComponent(w.town)
        ),
        j = await res.json();
      if (j && j[0]) pt = [+j[0].lat, +j[0].lon];
    } catch (e) {}
    cache.set(k, pt);
  }
  const pt = cache.get(k);
  if (!pt) return false;
  const rad = Math.PI / 180,
    dx = (r.x - pt[1]) * rad * Math.cos(((+r.y + pt[0]) * rad) / 2),
    dy = (r.y - pt[0]) * rad;
  return Math.hypot(dx, dy) * 6371 <= HI.townKm;
}
/* dni z pliku bez ośrodka z bazy: powstaje miejsce widoczne tylko dla autora (social15.sql); do ogólnej bazy po zatwierdzeniu przez admina */
async function hiNewPlaces() {
  let fail = "";
  for (const g of HI.G.filter(x => !x.id && x.nu && x.nu.on)) {
    try {
      const day = [...g.days.keys()].sort()[0],
        name = g.nu.name.trim() || "Nowe miejsce " + hiDm(day) + "." + day.slice(0, 4),
        r = await store.sb.rpc("import_place", { pname: name, pcc: g.nu.cc, plat: g.pt[0], plon: g.pt[1] });
      if (r.error) throw r.error;
      applyExtra([r.data]);
      g.id = r.data.id;
    } catch (e) {
      fail = String((e && e.message) || "zaloguj się").slice(0, 80);
    }
  }
  buildCountrySelect();
  buildDots();
  return fail;
}
/* własne niezatwierdzone miejsca; kopia lokalna, żeby były widoczne od startu */
try {
  applyExtra(JSON.parse(localStorage.getItem("skibeen.mine") || "[]"));
} catch (e) {}
async function loadMine(force) {
  try {
    const u = (await store.sb.auth.getSession()).data.session;
    if (!u) return localStorage.removeItem("skibeen.mine");
    /* jak loadExtra: bez powtórki przy starcie */
    if (force !== true && loadMine.u === u.user.id && Date.now() - loadMine.t < 15000) return loadMine.p;
    loadMine.u = u.user.id;
    loadMine.t = Date.now();
    return await (loadMine.p = loadMineNow(u));
  } catch (e) {}
}
async function loadMineNow(u) {
  try {
    const r = await store.sb.from("import_places").select("*").eq("user_id", u.user.id);
    if (r.error || !r.data) return;
    const rows = r.data.map(x => ({ id: x.id, mode: "w", data: x.data }));
    localStorage.setItem("skibeen.mine", JSON.stringify(rows));
    if (applyExtra(rows)) {
      buildCountrySelect();
      buildDots();
      renderAll();
    }
    const m = r.data.filter(x => x.merge_into);
    if (m.length) await hiMerge(m);
  } catch (e) {}
}
/* jeden wiersz na niezidentyfikowaną grupę dni: nazwa do poprawienia i ptaszek „dodaj” */
