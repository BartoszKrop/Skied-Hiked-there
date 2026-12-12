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
    work = [],
    p2 = n => String(n).padStart(2, "0");
  rows("MapRoutes", r => {
    const f = first.get(r.SessionId);
    if (!f || r.Timestamp < f.Timestamp) first.set(r.SessionId, r);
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
      route: f ? key : "",
      s: r.SessionId,
      e: r.SessionId + (r.ActivityTime || 0),
      src: "",
      hm: p2(t.getHours()) + ":" + p2(t.getMinutes())
    });
  });
  return work;
}
