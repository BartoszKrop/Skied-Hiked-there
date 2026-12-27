/* === Plany → Pakowanie: listy, szablony i otwarta lista (dane w PACKS, gotowe zestawy PACK_PRESETS w 16-trips) === */
let PKNEW = false; // rozwinięty wybór „Nowa lista”
const PKOPEN = new Set(); // rozwinięte zestawy w „Dodaj zestaw”
const PACK_ORDER = () => (MODE === "w" ? ["ski", "zima", "lato"] : ["lato", "zima", "ski"]);
const packN = n => `${n} ${tr(plur(n, "rzecz", "rzeczy", "rzeczy"))}`;
const packBar = (k, n) => `<div class="bar"><i class="${n && k === n ? "full" : ""}" style="width:${n ? (100 * k) / n : 0}%"></i></div>`;
/* top === true: od góry (inna treść na ekranie), inaczej przewinięcie zostaje */
function renderPacks(top) {
  const box = $("packs"),
    sc = $("v-pakowanie");
  if (!box || !sc.classList.contains("on")) return;
  const y = top === true ? 0 : sc.scrollTop,
    p = PACKS.find(x => x.id === packOpen);
  if (renderPacks.k !== packOpen) {
    renderPacks.k = packOpen;
    xfade(box);
  }
  p ? packOne(box, p) : packList(box);
  focusUI();
  lwSync();
  sc.scrollTop = y;
}
function packNew(name, items, x) {
  const p = Object.assign({ id: newTripId(), mode: MODE, name, items }, x);
  PACKS.unshift(p);
  packOpen = p.id;
  PKNEW = false;
  scheduleSave();
  renderPacks(true);
}
const packCopy = L => (L || []).map(i => ({ id: newTripId(), n: i.n, ok: false }));
function packList(box) {
  const mine = PACKS.filter(x => (x.mode || "s") === MODE),
    lists = mine.filter(x => !x.tpl),
    tpls = mine.filter(x => x.tpl),
    opt = (attr, name, sub) => `<button type="button" class="aci" ${attr}><span><b>${name}</b><small>${sub}</small></span>${IC.plus}</button>`;
  box.innerHTML = `${lists
    .map(x => {
      const n = (x.items || []).length,
        k = (x.items || []).filter(i => i.ok).length;
      return `<button type="button" class="pkc" data-id="${esc(x.id)}"><b>${esc(x.name || tr("Lista"))}</b><span>${k} / ${n}</span>${packBar(k, n)}</button>`;
    })
    .join("")}${
    PKNEW
      ? `<div class="pkpick"><div class="kzh"><h2>Nowa lista</h2><button type="button" class="pic" id="pkpx" aria-label="Zamknij">${IC.plus}</button></div><div class="acl">${tpls
          .map(x => opt(`data-tpl="${esc(x.id)}"`, esc(x.name || tr("Szablon")), `${tr("z szablonu")} · ${packN((x.items || []).length)}`))
          .join("")}${PACK_ORDER()
          .map(k => opt(`data-pre="${k}"`, esc(tr(PACK_PRESETS[k].name)), `${tr("gotowa lista")} · ${packN(PACK_PRESETS[k].items.length)}`))
          .join("")}${opt('id="pkone"', "Pusta lista", packN(0))}</div></div>`
      : lists.length
        ? `<button type="button" class="btn pri" id="pknew0">＋ Nowa lista</button>`
        : `<div class="emx pke"><h2>${tr("Od czego zacząć?")}</h2>${PACK_ORDER()
            .map(
              k =>
                `<button type="button" data-pre="${k}"><span class="tgi">${{ ski: IC.ski, zima: IC.snow, lato: IC.sun }[k] || IC.pack}</span><span class="tgx"><b>${esc(tr(PACK_PRESETS[k].name))}</b><small>${packN(PACK_PRESETS[k].items.length)}</small></span>${IC.plus}</button>`
            )
            .join("")}<button type="button" class="pkz" id="pkone">${IC.plus}${tr("Pusta lista")}</button></div>`
  }<div class="kzh"${lists.length || tpls.length ? "" : " hidden"}><h2>Moje szablony</h2></div><div class="acl">${tpls
    .map(
      x =>
        `<button type="button" class="aci" data-id="${esc(x.id)}"><span><b>${esc(x.name || tr("Szablon"))}</b><small>${packN((x.items || []).length)}</small></span><i class="acg">${IC.chev}</i></button>`
    )
    .join("")}<button type="button" class="aci ac" id="pktnew">${IC.plus}<span>Nowy szablon</span></button></div>`;
  const tog = on => () => {
    PKNEW = on;
    renderPacks();
  };
  if ($("pknew0")) $("pknew0").onclick = tog(true);
  if ($("pkpx")) $("pkpx").onclick = tog(false);
  if ($("pkone")) $("pkone").onclick = () => packNew(tr(MODE === "w" ? "Pakowanie na narty" : "Pakowanie w góry"), []);
  box.querySelectorAll("[data-pre]").forEach(
    b =>
      (b.onclick = () => {
        const k = b.dataset.pre;
        packNew(tr(PACK_PRESETS[k].name), packCopy(PACK_PRESETS[k].items.map(n => ({ n }))), { kind: k });
      })
  );
  box.querySelectorAll("[data-tpl]").forEach(
    b =>
      (b.onclick = () => {
        const x = PACKS.find(z => z.id === b.dataset.tpl);
        if (x) packNew(x.name, packCopy(x.items));
      })
  );
  $("pktnew").onclick = () => packNew(tr("Mój szablon"), [], { tpl: true });
  box.querySelectorAll("[data-id]").forEach(
    b =>
      (b.onclick = () => {
        packOpen = b.dataset.id;
        PKNEW = false;
        renderPacks(true);
      })
  );
}
function packOne(box, p) {
  p.items = p.items || [];
  const n = p.items.length,
    k = p.items.filter(i => i.ok).length,
    pre = PACK_PRESETS[PACK_KIND(p.kind || p.mode)],
    has = new Set(p.items.map(x => x.n)),
    sets = Object.entries(PACK_GR)
      .map(([g, name]) => {
        const all = pre.items.filter(d => pre.gr[d] === g);
        return { g, name, all, miss: all.filter(d => !has.has(d)) };
      })
      .filter(z => z.all.length),
    save = () => {
      scheduleSave();
      renderPacks();
    };
  box.innerHTML = `<div class="pkhd"><button type="button" class="pic" id="pkback" aria-label="Wszystkie listy" title="Wszystkie listy">${IC.chev}</button><input id="pkname" class="lin" maxlength="60" aria-label="${p.tpl ? "Nazwa szablonu" : "Nazwa listy"}" value="${esc(p.name || "")}"></div>
    ${p.tpl ? "" : `<div class="pkpr"><span>${k} / ${n} ${tr("spakowane")}</span>${packBar(k, n)}</div>`}
    <div class="pkl">${p.items
      .map(
        x =>
          `<div class="swr"><div class="swa"><button type="button" class="swb bad pkdl" data-id="${esc(x.id)}">Usuń</button></div><div class="kzi swc">${p.tpl ? `<span class="kzm"><b>${esc(x.n)}</b></span>` : `<label class="kzm"><input type="checkbox" class="tsk" data-id="${esc(x.id)}" ${x.ok ? "checked" : ""}><span><b>${esc(x.n)}</b></span></label>`}</div></div>`
      )
      .join(
        ""
      )}<div class="kzn"><input id="pkn" class="lin" maxlength="60" placeholder="Dodaj rzecz" aria-label="Dodaj rzecz"><button type="button" class="btn" id="pkadd">Dodaj</button></div></div>
    <div class="pkset"><h4>${tr("Dodaj zestaw")}</h4>${sets
      .map(
        z =>
          `<div class="pks"><button type="button" class="pksn" data-g="${z.g}" aria-expanded="${PKOPEN.has(z.g)}"${z.miss.length ? "" : " disabled"}><b>${tr(z.name)}</b><small>${z.miss.length ? z.miss.map(d => esc(tr(d))).join(", ") : tr("wszystko na liście")}</small></button>${z.miss.length ? `<button type="button" class="btn pksa" data-g="${z.g}" aria-label="${tr("Dodaj zestaw")}: ${tr(z.name)}">+ ${z.miss.length}</button>` : `<span class="pksk">${IC.check}</span>`}</div>${
            PKOPEN.has(z.g) && z.miss.length
              ? `<div class="pksg">${z.miss.map(d => `<button type="button" class="btn sm" data-n="${esc(d)}">+ ${esc(d)}</button>`).join("")}</div>`
              : ""
          }`
      )
      .join("")}</div>
    ${p.tpl ? '<button type="button" class="btn pri" id="pkuse">＋ Nowa lista z tego szablonu</button>' : ""}
    <div class="acl">${p.tpl ? "" : `<button type="button" class="aci" id="pkreset"${k ? "" : " disabled"}>${IC.ref}<span>Odznacz wszystko</span></button><button type="button" class="aci" id="pktpls"${n ? "" : " disabled"}>${IC.list}<span>Zapisz jako szablon</span></button>`}<button type="button" class="aci bad" id="pkdel">${IC.trash}<span>${p.tpl ? "Usuń szablon" : "Usuń listę"}</span></button></div>`;
  const back = () => {
    packOpen = null;
    renderPacks(true);
  };
  $("pkback").onclick = back;
  $("pkname").onchange = e => {
    p.name = e.target.value.trim().slice(0, 60);
    scheduleSave();
  };
  const add = (nm, foc) => {
    nm = String(nm || "")
      .trim()
      .slice(0, 60);
    if (!nm || p.items.some(x => x.n === nm)) return;
    p.items.push({ id: newTripId(), n: nm, ok: false });
    save();
    if (foc) $("pkn").focus({ preventScroll: true });
  };
  $("pkadd").onclick = () => add($("pkn").value, true);
  $("pkn").onkeydown = e => {
    if (e.key === "Enter") add(e.target.value, true);
  };
  box.querySelectorAll(".pksg button").forEach(b => (b.onclick = () => add(b.dataset.n)));
  box.querySelectorAll(".pksn").forEach(
    b =>
      (b.onclick = () => {
        PKOPEN.has(b.dataset.g) ? PKOPEN.delete(b.dataset.g) : PKOPEN.add(b.dataset.g);
        renderPacks();
      })
  );
  box.querySelectorAll(".pksa").forEach(
    b =>
      (b.onclick = () => {
        const z = sets.find(x => x.g === b.dataset.g),
          ids = new Set();
        z.miss.forEach(n => {
          const id = newTripId();
          ids.add(id);
          p.items.push({ id, n, ok: false });
        });
        save();
        toastUndo(tr("Dodano") + ": " + tr(z.name), () => {
          p.items = p.items.filter(x => !ids.has(x.id));
          save();
        });
      })
  );
  swipeRows(box);
  box.querySelectorAll(".tsk").forEach(
    b =>
      (b.onchange = () => {
        const x = p.items.find(z => z.id === b.dataset.id);
        if (!x) return;
        x.ok = b.checked;
        save();
      })
  );
  box.querySelectorAll(".pkdl").forEach(
    b =>
      (b.onclick = () => {
        const i = p.items.findIndex(z => z.id === b.dataset.id),
          x = p.items[i];
        if (!x) return;
        p.items = p.items.filter(z => z !== x);
        save();
        toastUndo(tr("Usunięto") + ": " + x.n, () => {
          if (p.items.some(z => z.id === x.id)) return;
          p.items.splice(i, 0, x); // z powrotem na to samo miejsce
          save();
        });
      })
  );
  if ($("pkreset"))
    $("pkreset").onclick = () => {
      p.items.forEach(x => (x.ok = false));
      save();
    };
  if ($("pktpls"))
    $("pktpls").onclick = () => {
      PACKS.unshift({ id: newTripId(), mode: p.mode || MODE, name: p.name || tr("Mój szablon"), items: packCopy(p.items), tpl: true });
      scheduleSave();
      toast(tr("Zapisano szablon"));
    };
  if ($("pkuse")) $("pkuse").onclick = () => packNew(p.name, packCopy(p.items));
  $("pkdel").onclick = async () => {
    if (!(await appConfirm((p.tpl ? "Usunąć szablon „" : "Usunąć listę „") + (p.name || "") + "”?", { ok: p.tpl ? "Usuń szablon" : "Usuń listę", bad: true })))
      return;
    PACKS = PACKS.filter(x => x !== p);
    scheduleSave();
    back();
  };
}
