/* ===== dzień na nartach bez zapisanych zjazdów (sam import z sumami) i pasek dni sezonu ===== */
/* słupki wszystkich dni sezonu (wysokość = km): stuknięcie przechodzi do tego dnia, także w zapisie dnia ze zjazdami */
function skdStrip(id, day) {
  if (MODE !== "w") return "";
  const k = dnKey(+day.slice(0, 4), +day.slice(5, 7)),
    L = dnDays()
      .filter(x => x.day && x.k === k)
      .reverse();
  if (L.length < 2) return "";
  const max = Math.max(1, ...L.map(x => x.km || 0));
  return `<div class="skse"><h4 class="nrh4">${tr("Sezon")} ${dnLab(k)} <small>${L.length} ${tr(plur(L.length, "dzień", "dni", "dni"))}</small></h4><div class="sksb">${L.map(
    x => {
      const on = x.id === id && x.day === day;
      return `<button type="button" data-sks="${esc(x.id)}|${x.day}"${on ? ' aria-current="true"' : ""} aria-label="${esc(wdDate(x.day))}, ${esc(x.n)}, ${skdNum(x.km || 0)} km"><i style="height:${Math.max(4, Math.round((82 * (x.km || 0)) / max))}px"></i><small>${+x.day.slice(8)}.${x.day.slice(5, 7)}</small></button>`;
    }
  ).join("")}</div></div>`;
}
/* po narysowaniu okna dnia: wybrany słupek na środku, stuknięcie w inny otwiera tamten dzień */
function skdStripBind(card) {
  const b = card.querySelector(".sksb");
  if (!b) return;
  const on = b.querySelector("[aria-current]");
  if (on) b.scrollLeft = on.offsetLeft - b.clientWidth / 2;
  b.onclick = e => {
    const x = e.target.closest("[data-sks]");
    if (x && !x.hasAttribute("aria-current")) skdOpen(...x.dataset.sks.split("|"));
  };
}
/* okno dnia bez zjazdów: góry z trasami całego ośrodka, liczby, dni sezonu i jak dołożyć zjazdy */
async function skdLite(id, day) {
  const p = byIdW[id],
    D = MODE === "w" ? dnDays() : [],
    x = D.find(q => q.id === id && q.day === day);
  if (!p || !x) return;
  const S = D.filter(q => q.day && q.k === x.k && q.km > 0).sort((a, b) => b.km - a.km),
    at = S.indexOf(x) + 1,
    cell = (v, l) => `<span><b>${v}</b><small>${l}</small></span>`;
  rtFrame(
    p.n,
    wdDate(day),
    `<div class="skday"><div id="skview"><div class="skmp"><div id="skmp"></div></div><p class="skcap">${tr("Trasy całego ośrodka")}</p></div>
<div class="skls"><div class="rtnum">${[x.km && cell(skdNum(x.km), "km"), x.vm && cell(Math.round(x.vm), "km/h max"), at && S.length > 1 && cell(`${at}. <i>${tr("z")} ${S.length}</i>`, tr("dzień sezonu według km"))].filter(Boolean).join("")}</div>${RO ? "" : dnTopHtml(x)}
${skdStrip(id, day)}${
      RO
        ? ""
        : `<div class="skadd"><b>${tr("Zjazdów z tego dnia jeszcze nie ma")}</b><p>${tr("Ten dzień ma tylko kilometry i prędkość. Wczytaj jeszcze raz plik, z którego go dodałeś: dni się nie powtórzą, a jeśli jest w nim ślad GPS, dojdą zjazdy, mapa i film z dnia.")}</p><button type="button" class="btn pri" id="sklimp">${IC.route}${tr("Dołóż zjazdy")}</button></div>`
    }<div class="nrb"><button type="button" id="sklgo">${tr("Otwórz ośrodek")} ›</button></div></div></div>`
  );
  $("rtcx").onclick = closeAccount;
  const box = $("skmp"),
    card = box.closest(".card");
  card.classList.add("skcard", "sklite");
  skdStripBind(card);
  if ($("sklimp")) $("sklimp").onclick = openHealthImport;
  $("sklgo").onclick = () => {
    closeAccount();
    openSheet(id);
  };
  const none = () => box.isConnected && card.querySelector("#skview").remove(),
    F = await psNear(p).catch(() => []);
  if (!F.length) return none();
  const own = (await pmRuns(p).catch(() => ({ own: [] }))).own.filter(f => f.properties.t !== "l" && f.geometry.coordinates.length > 1);
  if (!box.isConnected) return;
  if (!own.length) return none();
  const G = { runs: own.map(f => ({ L: f.geometry.coordinates, c: f.properties.c, up: null })) },
    M = skdView(box, G, { num: () => "", col: i => nrRunCol(G.runs[i].c), key: i => i }),
    was = SKD.lite && SKD.lite.id === id ? SKD.lite.s : null,
    net = navigator.connection || {};
  await M.set(was || skdFlat(G, F));
  if (was || !box.isConnected || !o3ok() || net.saveData || /2g/.test(net.effectiveType || "") || navigator.onLine === false) return;
  /* góry w 3D dopiero, gdy ktoś został na tym dniu, i jedne naraz: szybkie przeskakiwanie słupków nie zapycha telefonu */
  await new Promise(ok => setTimeout(ok, 700));
  while (SKD.sh3 && box.isConnected) await new Promise(ok => setTimeout(ok, 400));
  if (!box.isConnected) return;
  SKD.sh3 = true;
  const s = await skdShot3(p, G, F).catch(e => (console.warn("mapa ośrodka:", e), null));
  SKD.sh3 = false;
  if (!s) return;
  SKD.lite = { id, s };
  if (box.isConnected) M.set(s);
}
