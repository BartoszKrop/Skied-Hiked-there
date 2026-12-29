/* ===== ślady na koncie: wysyłka, lista z innych urządzeń, pobieranie dopiero przy otwarciu, usuwanie (docs/nagrywanie.md) ===== */
/* opisy leżą w tym samym IndexedDB co nagrania: own = czyje, far = punkty są na razie tylko na koncie, mode "i" = ślad dnia z importu (poza „Moje nagrania”).
   TRK w localStorage: {uid, sent: {id: "długość|skrót opisu"}, del: [id]} */
const TRK_KEY = "skibeen.trk",
  TRK = { busy: false, more: false, list: "", t: 0 },
  trkOff = () => localStorage.getItem("skibeen.trkoff") === "1",
  trkReady = () => !!(store && store.sb && store.uid && SY.att && !RO && !trkOff()),
  /* konto odpowiedziało w tej sesji: dopiero wtedy ekran mówi, że ślady są na koncie */
  trkLive = () => trkReady() && TRK.list === store.uid,
  trkReg = () => {
    let o = null;
    try {
      o = JSON.parse(localStorage.getItem(TRK_KEY));
    } catch (e) {}
    return o && o.uid === store.uid ? o : { uid: store.uid, sent: {}, del: [] };
  },
  trkPut = o => {
    try {
      localStorage.setItem(TRK_KEY, JSON.stringify(o));
    } catch (e) {}
  },
  trkMeta = m => {
    const { own, far, ...x } = m;
    return x;
  },
  trkSig = m => {
    const s = JSON.stringify(trkMeta(m));
    let h = 5381;
    for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
    return Math.round(m.seen || 0) + "|" + h.toString(36);
  };
/* punkty ↔ tekst: różnice kolejnych odczytów (stopnie ·1e6, czas i wysokość ·10), spakowane; "1:" gzip, "0:" bez pakowania */
async function trkPack(P) {
  let a = [0, 0, 0, 0];
  const s = P.map(q => {
    const b = [Math.round(q[0] * 1e6), Math.round(q[1] * 1e6), Math.round(q[2] * 10), q[3] == null ? null : Math.round(q[3] * 10)],
      d = b.map((v, i) => (v === null ? "" : v - a[i]));
    a = b.map((v, i) => (v === null ? a[i] : v));
    return d.join() + "," + Math.round(q[4] || 0) + (q[5] ? "," + q[5] : "");
  }).join(";");
  if (!window.CompressionStream) return "0:" + s;
  const u = new Uint8Array(await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer());
  let t = "";
  for (let i = 0; i < u.length; i += 8192) t += String.fromCharCode(...u.subarray(i, i + 8192));
  return "1:" + btoa(t);
}
async function trkUnpack(t) {
  let s = t.slice(2);
  if (t[0] === "1") {
    const u = Uint8Array.from(atob(s), c => c.charCodeAt(0));
    s = await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
  }
  let a = [0, 0, 0, 0];
  return s.split(";").map(x => {
    const v = x.split(","),
      e = v[3] === "";
    a = a.map((p, i) => (v[i] === "" ? p : p + +v[i]));
    const q = [a[0] / 1e6, a[1] / 1e6, a[2] / 10, e ? null : a[3] / 10, +v[4]];
    if (v[5]) q[5] = +v[5];
    return q;
  });
}
/* wszystkie opisy z tego urządzenia, które wolno pokazać temu kontu */
const trkAll = async () => ((await nrTx(m => m.getAll()).catch(() => [])) || []).filter(m => !m.own || !store.uid || m.own === store.uid);
/* punkty, których nie ma w telefonie: z konta, a potem zostają na urządzeniu */
async function trkLoad(id) {
  const m = await nrTx(s => s.get(id)).catch(() => null);
  if (!m || !m.far || !store.sb || !store.uid) return [];
  const r = await store.sb.from("tracks").select("pts").eq("user_id", store.uid).eq("id", id).maybeSingle();
  if (r.error || !r.data || !r.data.pts) return [];
  const P = await trkUnpack(r.data.pts);
  delete m.far;
  await nrTx((s, p) => (s.put(m), p.put(P, [id, 0]), null), true).catch(() => {});
  return P;
}
/* ślady, których czas zachodzi na dzień na nartach (na innym urządzeniu dzień nie zna swoich nagrań) */
const trkOfDay = (r, L) => L.filter(m => m.mode !== "s" && Math.min(r.t1 * 1000, m.t0 + (m.seen || 0) * 1000) - Math.max(r.t0 * 1000, m.t0) > 0);
/* pierwszy raz pytamy: wcześniej obiecywaliśmy, że ślad nie opuszcza telefonu */
async function trkAsk() {
  if (localStorage.getItem("skibeen.trkinfo")) return true;
  if (TRK.ask || document.hidden || NR.on || curId || document.querySelector("#acctov.in,#appdlg.in,#udbar,#toast.on.u")) return false;
  TRK.ask = true;
  const ok = await appConfirm(
    tr(
      "Nagrane ślady mogą być też na Twoim koncie. Nie zginą razem z telefonem i zobaczysz je na komputerze. Widzisz je tylko Ty, a zmienisz to w ustawieniach."
    ),
    { ok: "Zapisuj na koncie", no: "Tylko w telefonie" }
  );
  TRK.ask = false;
  if (ok === null || ok === undefined) return false;
  trkInfo(ok);
  return ok;
}
const trkInfo = on => {
  localStorage.setItem("skibeen.trkinfo", "1");
  if (on) localStorage.removeItem("skibeen.trkoff");
  else localStorage.setItem("skibeen.trkoff", "1");
};
/* jedna runda: usunięcia, lista z konta (raz na sesję), nowe i zmienione nagrania */
async function trkSync() {
  if (!trkReady() || !navigator.onLine) return;
  if (TRK.busy) return void (TRK.more = true);
  TRK.busy = true;
  const uid = store.uid,
    T = () => store.sb.from("tracks"),
    mine = () => store.uid === uid && trkReady();
  try {
    let g = trkReg();
    for (const id of g.del.slice()) {
      const r = await T().update({ gone: true, pts: null, meta: {} }).eq("user_id", uid).eq("id", id);
      if (r.error) throw r.error;
      g = trkReg();
      g.del = g.del.filter(x => x !== id);
      delete g.sent[id];
      trkPut(g);
    }
    if (TRK.list !== uid) await trkPull(uid);
    if (!mine()) return;
    await trkSweep();
    const cur = nrLs(),
      L = (await trkAll()).filter(m => !m.far && m.st !== "rec" && !(cur && cur.m.id === m.id) && !(NR.on && NR.m.id === m.id));
    for (const m of L) {
      const sig = trkSig(m),
        was = trkReg().sent[m.id];
      if (was === sig) continue;
      if (!(await trkAsk()) || !mine()) return;
      const same = was && was.split("|")[0] === sig.split("|")[0],
        row = { user_id: uid, id: m.id, kind: m.mode, meta: trkMeta(m) };
      if (!same) {
        const P = await nrPts(m.id);
        if (P.length < 2) continue;
        row.pts = await trkPack(P);
        row.gone = false;
      }
      const r = same
        ? await T().update({ kind: row.kind, meta: row.meta }).eq("user_id", uid).eq("id", m.id)
        : await T().upsert(row, { onConflict: "user_id,id" });
      if (r.error) {
        console.warn("ślady:", r.error);
        if (r.error.code) continue; // jeden odrzucony nie blokuje reszty
        break;
      }
      /* usunięte w trakcie wysyłania: usunięcie czeka już w kolejce */
      const now = await nrTx(s => s.get(m.id)).catch(() => null);
      if (!now) continue;
      if (now.own !== uid) await nrTx(s => s.put({ ...now, own: uid }), true).catch(() => {});
      const h = trkReg();
      h.sent[m.id] = sig;
      trkPut(h);
    }
  } catch (e) {
    console.warn("ślady:", e);
  } finally {
    TRK.busy = false;
    if (TRK.more) ((TRK.more = false), trkSoon());
  }
}
/* opisy z konta bez punktów; nowszy opis z innego urządzenia zastępuje niezmieniony tutaj */
async function trkPull(uid) {
  const r = await store.sb.from("tracks").select("id,kind,meta,gone").eq("user_id", uid);
  if (r.error) throw r.error;
  const g = trkReg(),
    M = new Map((await trkAll()).map(m => [m.id, m]));
  for (const q of r.data || []) {
    const id = +q.id,
      have = M.get(id);
    if (q.gone) {
      if (have && (have.far || g.sent[id])) await nrDel(id, true);
      delete g.sent[id];
    } else {
      const m = { ...q.meta, id, mode: q.kind, own: uid };
      if (!have) await nrTx(s => s.put({ ...m, far: 1 }), true);
      else if (have.far || g.sent[id] === trkSig(have)) {
        if (have.far) m.far = 1;
        if (trkSig(m) !== trkSig(have)) await nrTx(s => s.put(m), true);
      } else continue;
      g.sent[id] = trkSig(m);
    }
  }
  /* skasowane z konta w całości: opis bez punktów nie ma już czego pokazać */
  const on = new Set((r.data || []).map(q => +q.id));
  for (const m of M.values()) if (m.far && !on.has(m.id)) await nrDel(m.id, true);
  trkPut(g);
  TRK.list = uid;
}
/* ślady z importu, których dnia już nie ma (usunięty dzień, cofnięty import) */
async function trkSweep() {
  if (SKD.pulled !== store.uid || HI.run) return;
  const D = skdRaw().filter(r => !r.del && (!r.own || r.own === store.uid));
  for (const m of await trkAll()) if (m.mode === "i" && !D.some(r => trkOfDay(r, [m]).length)) await nrDel(m.id);
}
/* zbiera zmiany z kilku sekund w jedną rundę */
function trkSoon(ms = 3000) {
  clearTimeout(TRK.t);
  TRK.t = setTimeout(trkSync, ms);
}
addEventListener("online", () => trkSoon());
addEventListener("visibilitychange", () => !document.hidden && trkSoon());
/* ustawienie „Zapisuj ślady na koncie” */
async function trkSwitch() {
  if (trkOff()) {
    trkInfo(true);
    TRK.list = "";
    trkPut({ uid: store.uid, sent: {}, del: [] });
    trkSoon(100);
    return true;
  }
  const L = await trkAll(),
    far = L.filter(m => m.far && m.mode !== "i").length;
  if (
    !(await appConfirm(
      tr("Ślady znikną z konta i zostaną tylko w telefonie.") + (far ? ` ${tr("Nagrania, których tu jeszcze nie otwierano, przepadną:")} ${far}.` : ""),
      {
        ok: "Usuń z konta",
        bad: true
      }
    ))
  )
    return false;
  if (store.sb && store.uid) {
    const r = await store.sb.from("tracks").delete().eq("user_id", store.uid);
    if (r.error) return (toast(tr("Nie udało się, spróbuj z internetem")), false);
  }
  trkInfo(false);
  for (const m of L) if (m.far) await nrDel(m.id, true);
  localStorage.removeItem(TRK_KEY);
  return true;
}
