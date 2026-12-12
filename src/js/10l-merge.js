/* === „Scal z” (social16.sql): miejsce z importu → istniejący ośrodek. Wizyty, ocena i notatka są w danych konta autora, więc przenosi je jego aplikacja === */
let merging = false;
/* przy sprzecznych ocenach lub notatkach pyta, co zachować; null = przerwane, spróbuje następnym razem */
async function hiMergeEntry(src, dst) {
  const a = wVisits[src],
    b = wVisits[dst];
  if (!a) return true;
  if (!b) {
    wVisits[dst] = a;
    delete wVisits[src];
    return true;
  }
  const has = v => !!v && !(typeof v === "object" && !Object.keys(v).length),
    name = id => (byIdW[id] || MERGED[id] || {}).n || id,
    take = {};
  for (const [keys, label, show] of [
    [["r", "rc"], "Ocena", e => (e.r ? e.r + "★" : "✓")],
    [["n"], "Notatka", e => "„" + String(e.n).slice(0, 60) + "”"]
  ]) {
    if (!keys.some(k => has(a[k]))) continue;
    let from = a;
    if (keys.some(k => has(b[k])) && keys.some(k => JSON.stringify(a[k] || "") !== JSON.stringify(b[k] || ""))) {
      const pick = await dlgBox(`${name(dst)}: ${tr(label)}. ${tr("Którą zachować?")}`, [
        { t: show(b) + " (" + name(dst) + ")", v: "b" },
        { t: show(a) + " (" + name(src) + ")", v: "a", pri: true }
      ]);
      if (pick !== "a" && pick !== "b") return null;
      from = pick === "a" ? a : b;
    } else if (keys.some(k => has(b[k]))) from = b;
    keys.forEach(k => (take[k] = from[k]));
  }
  Object.assign(b, take);
  ["t", "pr", "pd"].forEach(k => {
    if (!b[k] && a[k]) b[k] = a[k];
  });
  if (a.s === "v") b.s = "v";
  const have = new Set((b.stays || []).flatMap(s => (s.dl || []).map(x => x.t)));
  b.stays = sortStays(
    (b.stays || []).concat(
      (a.stays || []).flatMap(s => {
        if (!s.dl) return [s];
        s.dl = s.dl.filter(x => !have.has(x.t));
        return s.dl.length ? [hiFix(s)] : [];
      })
    )
  );
  delete wVisits[src];
  return true;
}
async function hiMerge(rows) {
  if (merging || RO || store.mode !== "sb") return;
  merging = true;
  try {
    for (const x of rows) {
      if (!byIdW[x.merge_into] || !(await hiMergeEntry(x.id, x.merge_into))) continue;
      scheduleSave();
      clearTimeout(saveTimer);
      await flush();
      if (dirty) break; // najpierw zapis na koncie, dopiero potem kasujemy wiersz
      await store.sb.rpc("import_place_merged", { pid: x.id });
      applyExtra([{ id: "ovr:" + x.id, mode: "w", data: { hidden: true } }]);
      renderAll();
    }
  } catch (e) {}
  merging = false;
}
/* panel admina: lista ośrodków od najbliższego miejsca z importu */
function hiMergeOpts(d, not) {
  const far = r => Math.hypot((r.x - d.x) * Math.cos((d.y * Math.PI) / 180), r.y - d.y);
  return (
    `<option value="">Scal z…</option>` +
    WINTER.R.filter(r => r.id !== not && !String(r.id).startsWith("x-w-imp-"))
      .sort((a, b) => far(a) - far(b))
      .map(r => `<option value="${esc(r.id)}">${esc(r.n)} (${esc(r.c)})</option>`)
      .join("")
  );
}
/* po „Połącz z” każde konto przenosi swoje wizyty i oceny ze starego id na nowe (też przez łańcuch połączeń) */
async function hiRedirects() {
  if (merging || RO) return;
  merging = true;
  let moved = false;
  try {
    for (const src of Object.keys(MERGED)) {
      if (!wVisits[src]) continue;
      let to = MERGED[src].to;
      for (let i = 0; i < 9 && MERGED[to]; i++) to = MERGED[to].to;
      if (to !== src && byIdW[to] && (await hiMergeEntry(src, to))) moved = true;
    }
    if (moved) {
      scheduleSave();
      renderAll();
    }
  } catch (e) {}
  merging = false;
}
/* admin, z karty ośrodka: jak usuwanie — potwierdzenie i wpis do zatwierdzenia w panelu */
function openMergePlace(r) {
  ovBox().innerHTML = `<div class="card"><h3>Połącz: ${esc(r.n)}</h3><div class="sub">Ten ośrodek zniknie, a wizyty i oceny przejdą do wybranego.</div><select class="sel" id="mgto">${hiMergeOpts({ x: r.x, y: r.y }, r.id)}</select><div style="display:flex;gap:8px;margin-top:10px"><button class="btn pri" id="mggo" style="flex:1">Połącz</button><button class="btn" id="mgx" style="flex:1">Anuluj</button></div></div>`;
  $("mgx").onclick = closeAccount;
  $("mggo").onclick = async () => {
    const to = byIdW[$("mgto").value];
    if (!to || !askTosia("Połączenie miejsca: " + r.n + " → " + to.n)) return;
    try {
      const ins = await store.sb.from("suggestions").insert({
        user_id: store.uid,
        username: (store.prof && store.prof.username) || store.name || "",
        mode: "w",
        name: ("Usunięcie przez połączenie: " + r.n + " → " + to.n).slice(0, 120),
        country: "",
        note: ("#id:" + r.id + " #into:" + to.id + " · połącz").slice(0, 500)
      });
      if (ins && ins.error) throw ins.error;
      closeAccount();
      alert("Dodano do propozycji zmian. Połączenie zatwierdzisz w panelu admina.");
    } catch (e) {
      alert("Nie udało się: " + String((e && e.message) || e).slice(0, 90));
    }
  };
}
