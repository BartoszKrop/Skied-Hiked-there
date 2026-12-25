/* === zaproszenie do wyjazdu z linku (#trip/<id>.<kod>): najpierw plan z górami w 3D, potem „Dołącz” ===
   Podgląd z bazy (`trip_preview`, social24.sql) działa bez konta: nazwa, daty, cele na dni, nicki. Zaproszenie leży w localStorage 14 dni,
   więc przeżywa logowanie, potwierdzenie e-maila w innej karcie i brak nicku; znika po dołączeniu albo „Nie teraz”. */
const JK = "skibeen.join";
function joinGet() {
  try {
    const j = JSON.parse(localStorage.getItem(JK) || "null");
    if (j && j.k && Date.now() - j.t < 12096e5) return j;
    localStorage.removeItem(JK);
  } catch (e) {}
  return null;
}
function joinSet(j) {
  try {
    j ? localStorage.setItem(JK, JSON.stringify(j)) : localStorage.removeItem(JK);
  } catch (e) {}
}
(function () {
  const m = /^#trip\/([0-9a-f-]{36})\.([0-9a-z]+)$/i.exec(location.hash);
  if (!m) return;
  joinSet({ k: m[1] + "." + m[2], t: Date.now() });
  try {
    history.replaceState(null, "", location.pathname + location.search);
  } catch (e) {}
})();
let JP = null, // { k, t: wyjazd z podglądu }
  joinBusy = false;
async function joinLoad(k) {
  if (JP && JP.k === k) return JP.t;
  const [tid, tok] = k.split("."),
    r = await store.sb.rpc("trip_preview", { tid, tok });
  if (r.error) throw r.error;
  const d = r.data;
  if (!d) return null;
  JP = {
    k,
    t: {
      id: tid,
      name: String(d.name || tr("Wyjazd")),
      from: d.from || "",
      to: d.to || "",
      mode: d.mode === "w" ? "w" : "s",
      base: d.base || "",
      owner_name: d.owner || "",
      members: Array.isArray(d.members) ? d.members : [],
      items: Array.isArray(d.items) ? d.items : [],
      shared: true,
      dn: {},
      costs: []
    }
  };
  return JP.t;
}
/* przy starcie i po zalogowaniu; go = kliknięto „Dołącz” (także przed zalogowaniem) */
async function tryJoin() {
  const j = joinGet();
  if (!j || !SBC || !store.sb || RO || joinBusy) return;
  joinBusy = true;
  try {
    const tid = j.k.split(".")[0];
    if (store.authed && SHT.some(x => x.id === tid)) {
      joinSet(null);
      return joinOpen(tid);
    }
    if ($("gnick")) return;
    if (store.authed && j.go) return await joinDo(j);
    let t = null;
    try {
      t = await joinLoad(j.k);
    } catch (e) {
      return; // brak sieci: zaproszenie czeka na następne otwarcie
    }
    if (!t) {
      joinSet(null);
      return alert("To zaproszenie już nie działa. Poproś o nowy link.");
    }
    joinShow(t);
  } finally {
    joinBusy = false;
  }
}
async function joinDo(j) {
  if ($("gnick")) return; // trwa wybór nicku po logowaniu Google: zapis nicku (saveProf) wraca tutaj
  if (!store.prof || !store.prof.username) {
    openAccount();
    setGo("acc");
    return toast(tr("Ustaw nazwę użytkownika, a dołączysz do wyjazdu"));
  }
  const [tid, tok] = j.k.split("."),
    r = await store.sb.rpc("join_trip", { tid, tok });
  if (r.error) {
    const m = String(r.error.message || "");
    if (/bad invite/i.test(m)) {
      joinSet(null);
      return alert("To zaproszenie już nie działa. Poproś o nowy link.");
    }
    return toast(tr("Nie udało się dołączyć, spróbuj ponownie"));
  }
  joinSet(null);
  await loadShared(true);
  joinOpen(tid);
  toast(tr("Dołączyłeś do wyjazdu ✓"));
}
function joinOpen(tid) {
  if ($("acctov") && $("acctov").style.display !== "none") leaveAccount();
  tripOpen = tid;
  tripTab = "p";
  const t = SHT.find(x => x.id === tid);
  if (t && MODE !== t.mode) setMode(t.mode);
  show("wyjazdy");
  renderTrips();
}
function joinShow(t) {
  if (MODE !== t.mode) setMode(t.mode);
  const W = t.mode === "w",
    ov = ovBox(),
    ppl = [t.owner_name, ...t.members].filter(Boolean),
    D = tripDays(t),
    base = tripBase(t),
    days = [...new Set(t.items.map(i => i.day))].sort((a, b) => a - b),
    lab = d => {
      if (!t.from) return tr("Dzień") + " " + d;
      const x = new Date(+new Date(t.from + "T12:00") + (d - 1) * 864e5);
      return `<b>${x.getDate()}.${String(x.getMonth() + 1).padStart(2, "0")}</b><small>${x.toLocaleDateString(LOC(), { weekday: "short" })}</small>`;
    },
    has3 = window.WebGL2RenderingContext && (W ? base : trip3dL(t).length),
    { k, p, m } = okWybor(t),
    o = { m, p, W: 390, H: 260, seed: okHash(t.id) + 11 };
  ov.innerHTML = `<div class="card fcard inv"><div class="invh"><div class="inva">${k ? okSvg(k, o) : granDni(okDni(t), { ...o, top: 110, pora: p })}</div><div class="inv3"></div><button type="button" class="ovx" id="invx" aria-label="${tr("Zamknij")}">✕</button>${has3 ? `<button type="button" class="m3b" id="inv3d">3D</button>` : ""}</div>
<div class="invb"><small>${t.owner_name ? `@${esc(t.owner_name)} ` : ""}${tr("zaprasza Cię na wyjazd")}</small><h2>${esc(t.name)}</h2><div class="invd">${[t.from ? tripSpan(t) : "", D ? tr(D + " " + plur(D, "dzień", "dni", "dni")) : ""].filter(Boolean).join(", ")}</div>
${
  ppl.length
    ? `<div class="invp"><span class="inva2">${ppl
        .slice(0, 5)
        .map(u => `<i style="--pc:${pc(u)}">${esc(u.charAt(0).toUpperCase())}</i>`)
        .join("")}</span><span>${ppl
        .slice(0, 3)
        .map(u => "@" + esc(u))
        .join(", ")}${ppl.length > 3 ? ` +${ppl.length - 3}` : ""}</span></div>`
    : ""
}
${base ? `<div class="invo"><b>${esc(base.n)}</b><small>${placeSum(base)}</small></div>` : ""}
${
  days.length
    ? `<div class="invl">${days
        .map(
          d =>
            `<div><span>${lab(d)}</span><p>${t.items
              .filter(i => i.day === d)
              .map(i => esc(i.n))
              .join(", ")}</p></div>`
        )
        .join("")}</div>`
    : ""
}</div>
<div class="invf"><button type="button" class="btn pri" id="invgo">${tr("Dołącz")}</button><button type="button" class="btn" id="invno">${tr("Nie teraz")}</button></div></div>`;
  ov.classList.add("full");
  $("invx").onclick = () => closeAccount(); // zamknięcie bez decyzji: pokaże się przy następnym otwarciu
  $("invno").onclick = () => {
    joinSet(null);
    closeAccount();
  };
  $("invgo").onclick = async e => {
    const j = joinGet() || { k: JP.k, t: Date.now() };
    j.go = 1;
    joinSet(j);
    if (!store.authed) return openLogin();
    e.target.disabled = true;
    await joinDo(j);
    e.target.disabled = false;
  };
  if ($("inv3d")) $("inv3d").onclick = () => trip3d(t, () => joinShow(t));
  if (has3 && !(navigator.connection || {}).saveData) joinMap(t, ov.querySelector(".inv3"), ov);
}
/* góry u góry zaproszenia; rysowana okładka zostaje, dopóki teren się nie wczyta */
async function joinMap(t, box, ov) {
  m3Drop();
  const W = t.mode === "w",
    L = W ? [] : trip3dL(t),
    r = W ? tripBase(t) : L[0].r,
    M = (M3 = { map: null }),
    ok = () => M3 === M && box.isConnected;
  M.ob = new MutationObserver(() => M3 === M && (!box.isConnected || ov.style.display === "none") && m3Drop());
  M.ob.observe(ov, { attributes: true, attributeFilter: ["style"], childList: true });
  try {
    await mlLoad();
    const C = mlStyle.C,
      [st, D] = await Promise.all([mlDetailStyle(), W ? pmRuns(r) : pmGeo(r)]);
    if (C) mlStyle.C = C;
    if (!ok()) return;
    if (!W) {
      D.p = L.map(x => x.r.hikes[x.k].ll);
      D.b = pmBox(D.p, r);
    }
    st.layers = st.layers.filter(l => l.type !== "symbol");
    m3Style(st, r.y, 1.4);
    const dir = W ? D.up : m3Dir(r),
      map = (M.map = new maplibregl.Map({
        container: box,
        style: st,
        bounds: D.b,
        fitBoundsOptions: { padding: { top: 90, bottom: 60, left: 40, right: 40 }, bearing: dir, maxZoom: 12.5 },
        bearing: dir,
        pitch: 60,
        pixelRatio: Math.min(devicePixelRatio || 1, 2),
        interactive: false,
        attributionControl: false
      })),
      fit = () => ok() && m3Fit(map, D.p, { top: 104, bottom: 64, left: 44, right: 44 });
    map.on("style.load", () => {
      if (W) {
        pmWinter(map, r, D, false);
        pmFav(map);
      } else {
        D.tr = pmTrails(D.b);
        pmSummerNet(map, D);
        pmLate(map, D, ok);
        const at = {};
        L.forEach(x => {
          const q = x.r.hikes[x.k].ll;
          (at[q] = at[q] || { q, d: [] }).d.push(x.d);
        });
        Object.values(at).forEach(({ q, d }) => {
          const e = document.createElement("div");
          e.className = "m3p";
          e.innerHTML = `<b>${[...new Set(d)].join(", ")}</b><i></i>`;
          new maplibregl.Marker({ element: e, anchor: "bottom" }).setLngLat(q).addTo(map);
        });
      }
      fit();
      map.once("idle", () => {
        fit();
        ok() && map.once("idle", () => ok() && box.classList.add("on"));
      });
    });
  } catch (e) {
    if (M3 === M) m3Drop();
  }
}
if (SBC) setTimeout(() => !store.authed && !authPending && tryJoin(), 1200);
