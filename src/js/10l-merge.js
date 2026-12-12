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
    name = id => (byIdW[id] || {}).n || id,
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
function hiMergeOpts(d) {
  const far = r => Math.hypot((r.x - d.x) * Math.cos((d.y * Math.PI) / 180), r.y - d.y);
  return (
    `<option value="">Scal z…</option>` +
    WINTER.R.filter(r => !String(r.id).startsWith("x-w-imp-"))
      .sort((a, b) => far(a) - far(b))
      .map(r => `<option value="${esc(r.id)}">${esc(r.n)} (${esc(r.c)})</option>`)
      .join("")
  );
}
