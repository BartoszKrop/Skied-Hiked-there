/* === renderAll, instalacja PWA, wycieczka powitalna, wyszukiwanie na mapie === */
const mineDone = {};
function mineDefault() {
  try {
    if (RO || !store || !store.authed || mineDone[MODE] || !R.length) return;
    if (!R.some(r => marked(r.id))) return;
    mineDone[MODE] = true;
    if (fStat === "all") setFStat("mine");
  } catch (e) {}
}
function renderAll() {
  splitSync();
  mineDefault();
  renderHeader();
  renderList();
  renderTiers();
  renderStats();
  renderTrips();
  renderPacks();
  mapRefresh();
  updateFab();
}
setInterval(() => {
  try {
    updateFab();
  } catch (e) {}
}, 60000);
/* auto-aktualizacja: po powrocie do aplikacji sprawdź, czy jest nowsza wersja, i przeładuj */
{
  let chk = 0;
  const upd = () => {
    const n = Date.now();
    if (n - chk < 20000) return;
    chk = n;
    fetch("./?v=" + n, { cache: "no-store" })
      .then(r => (r.ok ? r.text() : ""))
      .then(h => {
        const m = /const APPV = "(v\d+)"/.exec(h);
        if (m && m[1] !== APPV) {
          const busy = document.querySelector("#appdlg, .ov.on, .overlay.on, textarea:focus, input:focus");
          if (!busy) location.reload();
        }
      })
      .catch(() => {});
  };
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") upd();
  });
  window.addEventListener("pageshow", upd);
  setTimeout(upd, 4000);
}

/* przycisk „Zapisz” przy notatkach: zapis i tak dzieje się na bieżąco przy pisaniu; przycisk tylko wymusza natychmiastowy zapis i potwierdza go */
document.addEventListener("click", e => {
  const b = e.target && e.target.closest && e.target.closest(".svbtn");
  if (!b) return;
  try {
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    scheduleSave();
    clearTimeout(saveTimer);
    flush();
    toast("Zapisano ✓");
  } catch (x) {}
});
document.addEventListener("click", e => {
  if (e.target && e.target.id === "sgbtn") openSuggest(fQ ? $("q").value || "" : "");
});
/* instalacja jako aplikacja (PWA) */
let instPrompt = null;
const isStandalone = () => navigator.standalone === true || (window.matchMedia && matchMedia("(display-mode: standalone)").matches);
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
const isIOSSafari = () => isIOS() && !/crios|fxios|edgios|opios|gsa\//i.test(navigator.userAgent);
/* wskazówki instalacji zależne od systemu i przeglądarki; każdy krok to osobny tekst (tłumaczenia po kluczu) */
function instEnv() {
  const ua = navigator.userAgent || "",
    ios = isIOS() || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1),
    android = /android/i.test(ua);
  const os = ios
    ? /ipad/i.test(ua) || /Macintosh/.test(ua)
      ? "iPad"
      : "iPhone"
    : android
      ? "Android"
      : /windows/i.test(ua)
        ? "Windows"
        : /cros/i.test(ua)
          ? "ChromeOS"
          : /mac/i.test(ua)
            ? "macOS"
            : /linux|x11/i.test(ua)
              ? "Linux"
              : "";
  let br = /fxios|firefox/i.test(ua)
    ? "Firefox"
    : /samsungbrowser/i.test(ua)
      ? "Samsung Internet"
      : /edg(e|a|ios)?\//i.test(ua)
        ? "Edge"
        : /opr\/|opios|opera/i.test(ua)
          ? "Opera"
          : /crios|chrome|chromium/i.test(ua)
            ? navigator.brave
              ? "Brave"
              : "Chrome"
            : /safari/i.test(ua)
              ? "Safari"
              : "";
  return { os, br, ios, android, desk: !ios && !android };
}
function installInfo() {
  const e = instEnv(),
    label = [e.os, e.br].filter(Boolean).join(" · ");
  let steps = [],
    note = "";
  if (e.ios) {
    if (e.br === "Safari")
      steps = ["Dotknij ikony Udostępnij (kwadrat ze strzałką) w dolnym lub górnym pasku.", "Przewiń listę i wybierz „Dodaj do ekranu początkowego”."];
    else {
      steps = ["Otwórz menu przeglądarki i dotknij „Udostępnij”.", "Wybierz „Dodaj do ekranu początkowego” (przewiń listę, jeśli nie widać)."];
      note = "Jeśli nie ma takiej opcji, otwórz tę stronę w Safari.";
    }
  } else if (e.android) {
    if (e.br === "Firefox") {
      steps = ["Otwórz menu przeglądarki (⋮).", "Wybierz „Zainstaluj”."];
      note = "Firefox dodaje tylko skrót do strony. Pełną aplikację zainstalujesz w Chrome.";
    } else if (e.br === "Samsung Internet") steps = ["Otwórz menu (≡).", "Wybierz „Dodaj stronę do”, a potem „Ekran główny”."];
    else steps = ["Otwórz menu przeglądarki (⋮).", "Wybierz „Zainstaluj aplikację” (czasem „Dodaj do ekranu głównego”)."];
  } else if (e.br === "Firefox") note = "Firefox na komputerze nie potrafi instalować aplikacji. Otwórz tę stronę w Chrome lub Edge albo dodaj zakładkę.";
  else if (e.br === "Safari" && e.os === "macOS") {
    steps = ["W menu „Plik” wybierz „Dodaj do Docka”."];
    note = "Wymaga macOS Sonoma lub nowszego.";
  } else if (e.br === "Edge")
    steps = ["Kliknij ikonę instalacji na końcu paska adresu (monitor ze strzałką).", "Albo: menu (⋯) → „Aplikacje” → „Zainstaluj tę witrynę jako aplikację”."];
  else if (e.br === "Chrome" || e.br === "Brave" || e.br === "Opera")
    steps = [
      "Kliknij ikonę instalacji na końcu paska adresu (monitor ze strzałką).",
      "Jeśli jej nie ma: menu (⋮) → „Zapisz i udostępnij” → „Zainstaluj stronę jako aplikację”."
    ];
  else steps = ["Otwórz menu przeglądarki.", "Poszukaj opcji „Zainstaluj aplikację” albo „Dodaj do ekranu głównego”."];
  return { label, steps, note };
}
function instStepsHtml() {
  const i = installInfo();
  return (
    (i.label ? `<div class="instl">${esc(i.label)}</div>` : "") +
    (i.steps.length ? `<ol class="inst">${i.steps.map(x => `<li>${esc(x)}</li>`).join("")}</ol>` : "") +
    (i.note ? `<div class="instn">${esc(i.note)}</div>` : "")
  );
}
window.addEventListener("beforeinstallprompt", e => {
  e.preventDefault();
  instPrompt = e;
  scheduleInstBar();
});
window.addEventListener("appinstalled", () => {
  instPrompt = null;
  hideInstBar();
});
function hideInstBar() {
  const b = $("instbar");
  if (b) b.style.display = "none";
}
async function doInstall() {
  if (instPrompt) {
    instPrompt.prompt();
    try {
      await instPrompt.userChoice;
    } catch (e) {}
    instPrompt = null;
    hideInstBar();
    return true;
  }
  return false;
}
function showInstBar() {
  if (isStandalone() || location.protocol.indexOf("http") !== 0) return;
  {
    const e = instEnv();
    if (!e.ios && !e.android) return;
  }
  try {
    if (localStorage.getItem("skibeen.instdismiss")) return;
  } catch (e) {}
  if (!instPrompt && !isIOS()) return;
  let b = $("instbar");
  if (!b) {
    b = document.createElement("div");
    b.id = "instbar";
    document.body.append(b);
  }
  b.innerHTML = `<div class="t"><b>${IC.phone} Dodaj do ekranu głównego</b>${instPrompt ? "Dzięki temu strona będzie działała jak aplikacja: na pełnym ekranie, także bez zasięgu." : "Dzięki temu strona będzie działała jak aplikacja." + instStepsHtml()}</div>${instPrompt ? `<button class="btn pri sm" id="instgo">Zainstaluj</button>` : isIOS() && !isIOSSafari() ? `<button class="btn pri sm" id="instcp">Kopiuj link</button>` : ""}<button class="btn sm" id="instx" aria-label="Zamknij">✕</button>`;
  b.style.display = "flex";
  const go = $("instgo");
  if (go) go.onclick = doInstall;
  const cp = $("instcp");
  if (cp)
    cp.onclick = async () => {
      try {
        await navigator.clipboard.writeText(location.href.split("#")[0]);
        cp.textContent = "Skopiowano ✓";
      } catch (e) {
        cp.textContent = "Nie udało się";
      }
    };
  $("instx").onclick = () => {
    hideInstBar();
    try {
      localStorage.setItem("skibeen.instdismiss", "1");
    } catch (e) {}
  };
}
/* instrukcja instalacji pokazuje się 40 s po zakończeniu lub odrzuceniu powitania i propozycji poradnika */
let instT = null,
  instReady = false;
function scheduleInstBar() {
  return; /* pasek chwilowo wyłączony (właściciel podpowiada znajomym sam); przywrócić: usunąć ten return. Instalacja nadal w Ustawieniach */
  if (instT || !instReady) return;
  instT = setTimeout(showInstBar, 40000);
}
function instAfterOnboarding() {
  instReady = true;
  if (isIOS() || instPrompt) scheduleInstBar();
}
function offerTour(fresh) {
  let seen = false;
  try {
    seen = localStorage.getItem("skibeen.tour") === "1";
  } catch (e) {}
  const has = Object.keys(wVisits).length + Object.keys(sVisits).length > 0;
  if (RO || seen || (!fresh && has)) {
    instAfterOnboarding();
    return;
  }
  if ($("tourask")) return;
  const b = document.createElement("div");
  b.id = "tourask";
  b.setAttribute("role", "dialog");
  b.innerHTML = `<button type="button" class="tax" aria-label="Zamknij">✕</button><b>Pokazać krótki poradnik?</b><span>Minuta i wiesz, jak używać aplikacji.</span><div><button type="button" class="btn pri sm tay">Pokaż</button><button type="button" class="btn sm tan">Nie, dzięki</button></div>`;
  document.body.append(b);
  const close = go => {
    try {
      localStorage.setItem("skibeen.tour", "1");
    } catch (e) {}
    b.classList.add("out");
    setTimeout(() => b.remove(), 200);
    try {
      if (!sessionStorage.getItem("skibeen.join")) show("mapa");
    } catch (e) {}
    if (go) startTour(true);
    else instAfterOnboarding();
  };
  b.querySelector(".tay").onclick = () => close(true);
  b.querySelector(".tan").onclick = () => close(false);
  b.querySelector(".tax").onclick = () => close(false);
}
$("bell").onclick = openInbox;
$("acct").onclick = openAccount;
updateAcct();
initListControls();
mapInit();
if (mlOn)
  setTimeout(() => {
    if (mlOn) mlStart();
  }, 50);
show(location.hash.slice(1) || "mapa");
if (RO && ROM && ROM !== MODE) setTimeout(() => setMode(ROM), 0);
{
  const ws = () => (document.getElementById("splash") ? setTimeout(ws, 250) : setTimeout(welcomePick, 500));
  setTimeout(ws, 1200);
}
/* link z publicznej strony miejsca (miejsca/<slug>/): ?p=<id> → właściwy tryb i karta miejsca, bez ekranu pierwszego wejścia */
const PLINK = (() => {
  try {
    const p = new URLSearchParams(location.search).get("p");
    if (!p || RO || !(byIdW[p] || byIdS[p])) return "";
    localStorage.setItem(LSM, byIdS[p] ? "s" : "w");
    localStorage.setItem("skibeen.picked", "1");
    history.replaceState(null, "", location.pathname + location.hash);
    return p;
  } catch (e) {
    return "";
  }
})();
if (PLINK) {
  const mk = markRead(),
    go = () => {
      if (document.getElementById("splash")) return setTimeout(go, 250);
      show("mapa");
      openSheet(PLINK);
      if (mk && mk.r.id === PLINK && mk.i >= 0) trvOpen(PLINK, mk.i);
    };
  setTimeout(go, 400);
}
try {
  if (localStorage.getItem(LSM) !== "w") setMode("s");
} catch (e) {}
$("frbtn").onclick = () => {
  if (show._t !== "znajomi" || SOC.ov || SETBK) return openFriends();
  if (history.state && history.state.fr) history.back();
  else show(openFriends.from || "mapa");
};
document.querySelector('#nav button[data-t="plany"]').style.display = RO ? "none" : "";
initStore();
if (!authPending) markApply();
startI18n();
loadDesc();
try {
  if (autoAll()) {
    showAll = true;
    mapRefresh();
  }
} catch (e) {}

try {
  applyTheme();
  setTimeout(buildFx, 0);
  matchMedia("(prefers-color-scheme: light)").addEventListener("change", applyTheme);
} catch (e) {}

/* wyszukiwarka na mapie */
function mapGoTo(r) {
  if (typeof ML !== "undefined" && ML) {
    ML.flyTo({ center: [r.x, r.y], zoom: Math.max(ML.getZoom(), 8.5), duration: 700 });
    return;
  }
  const rc = svg.getBoundingClientRect(),
    tw = Math.min(vb.w, 2.6),
    th = (tw * rc.height) / rc.width,
    tx = px(r.x) - tw / 2,
    ty = py(r.y) - th / 2;
  const a = { ...vb },
    t0 = performance.now(),
    D = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 420;
  mapFitted = true;
  (function st(t) {
    const k = D ? Math.min(1, (t - t0) / D) : 1,
      e = 1 - Math.pow(1 - k, 3);
    vb.x = a.x + (tx - a.x) * e;
    vb.y = a.y + (ty - a.y) * e;
    vb.w = a.w + (tw - a.w) * e;
    vb.h = a.h + (th - a.h) * e;
    if (k < 1) {
      applyVB(true);
      requestAnimationFrame(st);
    } else applyVB();
  })(t0);
}
function mapSearch() {
  let p = $("msrch");
  if (p) {
    p.querySelector("input").focus();
    return;
  }
  p = document.createElement("div");
  p.id = "msrch";
  p.innerHTML = `<div class="msi"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input type="search" placeholder="${tr(MODE === "w" ? "Szukaj ośrodka lub szlaku…" : "Szukaj miejsca lub szlaku…")}" autocomplete="off" enterkeyhint="go"><button class="msx" aria-label="Zamknij">×</button></div><div class="msr"></div>`;
  $("v-mapa").append(p);
  const inp = p.querySelector("input"),
    res = p.querySelector(".msr");
  const close = () => {
    p.classList.add("out");
    setTimeout(() => p.remove(), 160);
  };
  const pick = (id, hi) => {
    track("szukaj");
    if (hi != null && MODE !== "s") setMode("s");
    const r = byId[id];
    if (!r) return;
    close();
    if (!passF(r) && !marked(r.id)) {
      showAll = true;
    }
    mapRefresh();
    mapGoTo(r);
    setTimeout(
      () => {
        if (hi == null) return mapOpen(id);
        openSheet(id);
        if (hi != null) {
          hkOpen.add(r.id + ":" + hi);
          renderSheet();
        }
        if (hi != null)
          setTimeout(() => {
            const el = document.querySelector(`#sheet .hkhead[data-o="${hi}"]`);
            if (el) {
              const h = el.closest(".hike") || el;
              h.scrollIntoView({ block: "center", behavior: "smooth" });
              h.classList.add("hkflash");
              setTimeout(() => h.classList.remove("hkflash"), 1600);
            }
          }, 320);
      },
      document.body.classList.contains("wide") ? 0 : 450
    );
  };
  const draw = () => {
    const q = norm(inp.value.trim());
    if (q.length < 2) {
      res.innerHTML = "";
      return;
    }
    const L = R.filter(r => norm(r.n + " " + r.c.split(",").map(cname).join(" ")).includes(q))
      .sort((a, b) => norm(b.n).startsWith(q) - norm(a.n).startsWith(q) || (b.k || 0) - (a.k || 0))
      .slice(0, 5);
    const H = [];
    SUMMER.R.forEach(r =>
      (r.hikes || []).forEach((h, i) => {
        if (!h.del && norm(h.n).includes(q)) H.push({ r, h, i, st: norm(h.n).startsWith(q) });
      })
    );
    H.sort((a, b) => b.st - a.st);
    const row = r =>
      `<button data-id="${esc(r.id)}"><span class="msf">${flag(r.c.split(",")[0])}</span><span class="msn"><b>${esc(r.n)}</b><small>${esc(r.c.split(",").map(cname).join(", "))}</small></span>${marked(r.id) ? `<i class="msd ${isVis(r.id) ? "v" : "p"}"></i>` : ""}</button>`;
    const hrow = z =>
      `<button data-id="${esc(z.r.id)}" data-h="${z.i}"><span class="msf msh">${IC.foot}</span><span class="msn"><b>${esc(z.h.n)}</b><small>${tr("Szlak")} · ${esc(z.r.n)}</small></span>${z.h.d ? `<span class="msdf">${esc(z.h.d)}</span>` : ""}</button>`;
    const out =
      L.map(row).join("") +
      H.slice(0, Math.max(3, 8 - L.length))
        .map(hrow)
        .join("");
    res.innerHTML =
      out || `<div class="mse">${tr("Nic nie znaleziono")}${RO ? "" : `<button class="btn sm pri" data-add>${tr("Dodaj to miejsce")}</button>`}</div>`;
  };
  /* nic nie ma: Enter albo przycisk prowadzi prosto do dodawania tego miejsca */
  const add = () => {
    const q = inp.value.trim();
    close();
    if (SBC && store.admin) openAddPlace({ name: q, mode: MODE === "w" ? "w" : "s" });
    else if (SBC) openSuggest(q);
    else openQuickVisit();
  };
  inp.oninput = draw;
  inp.onkeydown = e => {
    if (e.key === "Escape") close();
    if (e.key === "Enter") {
      const b = res.querySelector("button");
      if (b) pick(b.dataset.id, b.dataset.h != null ? +b.dataset.h : null);
      else if (res.querySelector("[data-add]")) add();
    }
  };
  res.onclick = e => {
    if (e.target.closest("[data-add]")) return add();
    const b = e.target.closest("button[data-id]");
    if (b) pick(b.dataset.id, b.dataset.h != null ? +b.dataset.h : null);
  };
  p.querySelector(".msx").onclick = close;
  requestAnimationFrame(() => inp.focus());
}
$("msbtn").onclick = mapSearch;
$("mall").onclick = () => mapInit.all();
reopenSettings();
