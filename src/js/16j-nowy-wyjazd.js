/* === nowy wyjazd: bilet (cel, daty, nazwa, ekipa); wyjazd powstaje dopiero po „Utwórz” === */
async function tripInvite(t, u) {
  if (!t.shared) {
    const dd = shData(t),
      defs = new Set(Object.values(PACK_PRESETS).flatMap(k => k.items));
    dd.pack = (dd.pack || []).filter(x => !defs.has(x.n));
    const ins = await store.sb.from("shared_trips").insert({ owner: store.uid, owner_name: meName(), members: [], data: dd }).select("*").single();
    if (ins.error) throw ins.error;
    const nt = shNorm(ins.data);
    if (TCOV[t.id]) TCOV[nt.id] = TCOV[t.id];
    TRIPS = TRIPS.filter(x => x !== t);
    SHT.unshift(nt);
    tripOpen = nt.id;
    scheduleSave();
    t = nt;
  }
  const r = await store.sb.rpc("invite_to_trip", { tid: t.id, uname: u });
  if (r.error) throw r.error;
  return t;
}
function newTrip() {
  const W = MODE === "w",
    x = { id: newTripId(), name: "", from: "", to: "", note: "", items: [], dn: {}, costs: [], pack: [], cur: "zł", mode: MODE },
    fr = store.authed && meName() ? SOC.friends.slice(0, 12) : [],
    ekipa = new Set(),
    fld = (l, h) => `<label class="nwf"><span>${tr(l)}</span>${h}</label>`;
  ovBox().innerHTML = `<div class="card nwt"><h3>Nowy wyjazd</h3><div class="nwb">
    <label class="nwf nwd"><span>${tr("Dokąd")}</span><input id="nwq" autocomplete="off" maxlength="60" placeholder="${tr(W ? "Ośrodek" : "Miejsce")}"></label><div id="nwr" class="nwr" hidden></div>
    <div class="nw2">${fld("Od", `<input id="nwo1" type="date" class="lin">`)}${fld("Do", `<input id="nwo2" type="date" class="lin">`)}</div>
    ${fld("Nazwa (opcjonalnie)", `<input id="nwn1" maxlength="80">`)}</div>
    <div class="nws">${fr.length ? `<div class="nwe">${fr.map(u => `<button type="button" data-u="${esc(u)}" aria-pressed="false"><span class="odav" style="--pc:${pc(u)}">${esc(u.charAt(0).toUpperCase())}</span>@${esc(u)}</button>`).join("")}</div>` : ""}
    <button type="button" class="btn pri" id="nwok">Utwórz</button></div></div>`;
  const card = document.querySelector("#acctov>.nwt"),
    q = $("nwq"),
    res = $("nwr"),
    art = () => tripArt({ ...x, from: "" }, card.querySelector(".okb"));
  ovCover(x);
  const fill = () => {
    const v = norm(q.value.trim());
    x.base = "";
    const L =
      v.length < 2
        ? []
        : (W ? WINTER : SUMMER).R.filter(r => norm(r.n).includes(v))
            .sort((a, b) => norm(b.n).startsWith(v) - norm(a.n).startsWith(v) || (b.k || 0) - (a.k || 0))
            .slice(0, 5);
    res.hidden = !L.length;
    res.innerHTML = L.map(
      r =>
        `<button type="button" data-id="${esc(r.id)}">${esc(r.n)}<small>${esc(tr(cname(r.c.split(",")[0])))}${W && r.k ? ", " + tr(Math.round(r.k) + " km tras") : ""}</small></button>`
    ).join("");
  };
  q.oninput = fill;
  res.onclick = e => {
    const b = e.target.closest("button"),
      r = b && (W ? byIdW : byIdS)[b.dataset.id];
    if (!r) return;
    q.value = r.n;
    if (W) x.base = r.id;
    res.hidden = true;
    art();
  };
  const nwSet = (id, v) => {
    $(id).value = v;
    $(id).dispatchEvent(new Event("change"));
  };
  $("nwo1").onchange = e => {
    x.from = e.target.value;
    if (x.from && (!x.to || x.to < x.from)) nwSet("nwo2", x.from);
  };
  $("nwo2").onchange = e => {
    x.to = e.target.value;
    if (x.to && x.from && x.to < x.from) nwSet("nwo1", x.to);
  };
  card.querySelectorAll(".nwe button").forEach(
    b =>
      (b.onclick = () => {
        const u = b.dataset.u,
          on = !ekipa.has(u);
        ekipa[on ? "add" : "delete"](u);
        b.setAttribute("aria-pressed", on);
      })
  );
  $("nwok").onclick = async () => {
    x.name = $("nwn1").value.trim() || q.value.trim() || "Nowy wyjazd";
    TRIPS.unshift(x);
    tripOpen = x.id;
    tripTab = "p";
    tripSave();
    closeAccount();
    renderTrips();
    $("v-wyjazdy").scrollTop = 0;
    if (!ekipa.size) return;
    let t = x,
      bad = 0;
    for (const u of ekipa) {
      try {
        t = await tripInvite(t, u);
      } catch (e) {
        bad++;
      }
    }
    await socLoad();
    if (show._t === "wyjazdy" && tripOpen === t.id) renderTrips();
    toast(tr(bad ? "Nie udało się wysłać części zaproszeń" : "Zaproszenia wysłane"));
  };
}
