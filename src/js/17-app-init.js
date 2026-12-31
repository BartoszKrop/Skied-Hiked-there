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
  viewLater("tier", renderTiers);
  renderStats();
  viewLater("wyjazdy", renderTrips);
  renderPacks();
  mapRefresh();
  updateFab();
}
setInterval(() => {
  try {
    updateFab();
  } catch (e) {}
}, 60000);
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
    swipeAway(b, () => {
      b.style.transform = b.style.transition = b.style.opacity = "";
      $("instx").click();
    });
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
      if (!joinGet()) show("mapa");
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
if (mlOn) document.body.classList.add("mlwait");
/* gdyby interaktywna nie wstała (brak sieci przy pierwszym wejściu), po 10 s zostaje klasyczna */
setTimeout(() => document.body.classList.remove("mlwait"), 10000);
if (mlOn)
  setTimeout(() => {
    if (mlOn) mlStart();
  }, 50);
const BARE = !location.hash && !location.search; /* start bez adresu: można zacząć od planu dnia */
show(location.hash.slice(1) || "mapa");
setTimeout(viewsWarm, 2500);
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
setTimeout(() => appShortcut() || nrResume() || naResume() || dayStart(), 0); /* po całym pliku: potrzebują tego, co zdefiniowane niżej */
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
/* odległość edycyjna z przestawieniem liter; powyżej max przerywa */
function editDist(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let p2 = null,
    p = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const c = [i];
    let low = i;
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1]));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
      c[j] = v;
      low = Math.min(low, v);
    }
    if (low > max) return max + 1;
    p2 = p;
    p = c;
  }
  return p[b.length];
}
/* ile błędów ma zapytanie względem nazwy (słowo do słowa, także niedokończone); od 4 liter wolno 1, od 7 dwa; -1 = to nie to */
function typoScore(name, words) {
  const W = name.split(/[^a-z0-9]+/).filter(Boolean);
  let sum = 0;
  for (const q of words) {
    const max = q.length >= 7 ? 2 : q.length >= 4 ? 1 : 0;
    let best = max + 1;
    for (const w of W) {
      for (const cut of w.length > q.length + 1 ? [w.slice(0, q.length - 1), w.slice(0, q.length), w.slice(0, q.length + 1)] : [w])
        best = Math.min(best, editDist(q, cut, max));
      if (!best) break;
    }
    if (best > max) return -1;
    sum += best;
  }
  return sum;
}
/* lupka wyszła z mapy (do wyjazdu): „wstecz” wraca do wyników */
let MSBACK = false;
function msDrop() {
  if (!MSBACK) return;
  MSBACK = false;
  const p = $("msrch");
  if (p) p.remove();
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
    lwSync();
    setTimeout(() => p.remove(), 160);
  };
  p._x = close;
  lwSync();
  const pick = (id, hi) => {
    track("szukaj");
    if (hi != null && MODE !== "s") {
      setMode("s");
      toast(tr("Przełączono na lato"));
    }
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
  const row = r =>
      `<button data-id="${esc(r.id)}"><span class="msf">${flag(r.c.split(",")[0])}</span><span class="msn"><b>${esc(r.n)}</b><small>${esc(r.c.split(",").map(cname).join(", "))}</small></span>${marked(r.id) ? `<i class="msd ${isVis(r.id) ? "v" : "p"}"></i>` : ""}</button>`,
    hrow = z =>
      `<button data-id="${esc(z.r.id)}" data-h="${z.i}"><span class="msf msh">${IC.foot}</span><span class="msn"><b>${esc(z.h.n)}</b><small>${tr("Szlak")} · ${esc(z.r.n)}</small></span>${z.h.d ? `<span class="msdf">${esc(z.h.d)}</span>` : ""}</button>`,
    go = (kind, key, ic, name, sub) =>
      `<button data-go="${kind}" data-k="${esc(key)}"><span class="msf msh">${ic}</span><span class="msn"><b>${esc(name)}</b><small>${esc(sub)}</small></span></button>`,
    head = t => `<div class="msg">${tr(t)}</div>`;
  const goals = () => {
    const L = [];
    SUMMER.R.forEach(r => (r.hikes || []).forEach((h, i) => !h.del && L.push({ r, h, i, n: norm(h.n) })));
    return L;
  };
  /* przed wpisaniem: ostatnio oglądane, zaplanowane i (gdy położenie jest już znane) najbliższe */
  const hints = () => {
    const seen = new Set(),
      take = (L, n) =>
        L.filter(r => r && !seen.has(r.id))
          .slice(0, n)
          .map(r => (seen.add(r.id), r)),
      sec = (t, L) => (L.length ? head(t) + L.map(row).join("") : ""),
      inMode = new Map(R.map(r => [r.id, r]));
    return (
      sec(
        "Ostatnio oglądane",
        take(
          recentIds().map(id => inMode.get(id)),
          3
        )
      ) +
      sec(
        "Planowane",
        take(
          R.filter(r => isPlan(r.id)),
          3
        )
      ) +
      sec(
        "Najbliżej",
        ME
          ? take(
              R.filter(r => r.y != null).sort((a, b) => km2(ME, a) - km2(ME, b)),
              2
            )
          : []
      )
    );
  };
  const groups = q => {
    const hit = n => (n.startsWith(q) ? 2 : 1),
      G = [],
      add = (t, L, key, html) => {
        const top = L.filter(x => key(x).includes(q)).sort((a, b) => key(b).startsWith(q) - key(a).startsWith(q) || (b.k || 0) - (a.k || 0));
        if (top.length) G.push({ t, s: hit(key(top[0])), h: top.slice(0, 3).map(html).join("") });
      };
    add("Miejsca", R, r => norm(r.n + " " + r.c.split(",").map(cname).join(" ")), row);
    add("Cele", goals(), z => z.n, hrow);
    if (!RO) {
      add(
        "Wyjazdy",
        allTrips(),
        t => norm([t.name, ...Object.values(t.dn || {}), ...(t.items || []).map(i => i.n || (byId[i.p] || {}).n)].join(" ")),
        t => go("trip", t.id, IC.cal, t.name || tr("Wyjazd"), tripRange(t))
      );
      add(
        "Znajomi",
        frLow(),
        u => norm(u),
        u => go("fr", u, IC.users, "@" + u, tr("Znajomy"))
      );
      add(
        "Ustawienia",
        Object.keys(SETN).filter(k => (k !== "acc" || store.mode === "sb" || store.authed) && (k !== "adm" || store.admin)),
        k => norm(tr(SETN[k])),
        k => go("set", k, IC.flag, tr(SETN[k]), tr("Ustawienia"))
      );
    }
    return G.sort((a, b) => b.s - a.s);
  };
  /* literówka: cztery najbliższe nazwy miejsc i celów */
  const near = q => {
    const words = q.split(/[^a-z0-9]+/).filter(Boolean),
      L = [];
    R.forEach(r => {
      const d = typoScore(norm(r.n), words);
      if (d >= 0) L.push({ d, k: r.k || 0, h: row(r) });
    });
    goals().forEach(z => {
      const d = typoScore(z.n, words);
      if (d >= 0) L.push({ d, k: 0, h: hrow(z) });
    });
    return L.sort((a, b) => a.d - b.d || b.k - a.k)
      .slice(0, 4)
      .map(x => x.h)
      .join("");
  };
  const draw = () => {
    const q = norm(inp.value.trim());
    if (q.length < 2) {
      res.innerHTML = hints();
      return;
    }
    const G = groups(q);
    let out = G.map(g => head(g.t) + g.h).join("");
    const reg = regHit(q);
    if (reg) out = head("Region") + go("reg", q, IC.map, reg.n, regCnt(reg) + " · " + tr("Na mapie")) + out;
    if (!G.length && !reg) {
      const n = near(q);
      if (n) out += head("Czy chodziło o") + n;
      if (!RO)
        out += `<div class="mse">${n ? "" : tr("Nic nie znaleziono")}<button class="btn sm${n ? "" : " pri"}" data-add>${tr("Dodaj to miejsce")}</button></div>`;
      else if (!n) out = `<div class="mse">${tr("Nic nie znaleziono")}</div>`;
    }
    res.innerHTML = out;
  };
  /* wynik spoza mapy: znajomy i ustawienia otwierają się nad lupką, do wyjazdu trzeba przejść, więc „wstecz” wraca tutaj (lwLayers) */
  const open = (kind, key) => {
    track("szukaj");
    inp.blur();
    if (kind === "reg") {
      const g = regHit(key);
      close();
      return regMap(g);
    }
    if (kind === "fr") return openPerson(key);
    if (kind === "set") {
      openSettings();
      return setGo(key);
    }
    MSBACK = true;
    show("wyjazdy");
    navMark("plany");
    openTrip(key);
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
      const b = res.querySelector("button[data-id],button[data-go]");
      if (b) b.click();
      else if (res.querySelector("[data-add]")) add();
    }
  };
  res.onclick = e => {
    if (e.target.closest("[data-add]")) return add();
    const b = e.target.closest("button[data-id],button[data-go]");
    if (!b) return;
    if (b.dataset.go) open(b.dataset.go, b.dataset.k);
    else pick(b.dataset.id, b.dataset.h != null ? +b.dataset.h : null);
  };
  p.querySelector(".msx").onclick = close;
  draw();
  requestAnimationFrame(() => inp.focus());
}
/* telefon: dolny rząd przycisków mapy ma szerokość Listy i Filtrów razem (napis zależy od języka i liczby filtrów) */
if (window.ResizeObserver) {
  const a = $("mlist"),
    b = $("mfilt"),
    ro = new ResizeObserver(() => {
      if (b.offsetWidth) $("mapwrap").style.setProperty("--mcw", b.offsetLeft + b.offsetWidth - a.offsetLeft + "px");
    });
  ro.observe(a);
  ro.observe(b);
}
$("msbtn").onclick = mapSearch;
$("mebtn").onclick = meLocate;
$("nrbtn").hidden = !NR_ON || RO;
$("nrbtn").onclick = () => nrGo(MODE);
document.querySelectorAll(".legend [data-sk]").forEach(
  b =>
    (b.onclick = () => {
      snowKind = b.dataset.sk;
      mapRefresh();
      legSync();
    })
);
meInit();
pendInit();
$("mall").onclick = () => mapInit.all();
reopenSettings();

/* w dniach wyjazdu pierwsze otwarcie dnia (bez adresu) pokazuje dzisiejszy plan zamiast mapy; „wstecz” wraca na mapę */
function dayStart() {
  try {
    if (RO || PLINK || !BARE) return;
    const td = isoDay(new Date());
    if (localStorage.getItem("sht_dayseen") === td) return;
    localStorage.setItem("sht_dayseen", td);
    if (localStorage.getItem("sht_dayoff") === "1") return;
    const t = curTrip();
    if (!t || t.demo || tripStage(t) !== "d") return;
    goTrip(t);
    DAYOPEN = t.id;
  } catch (e) {}
}
/* skróty po przytrzymaniu ikony (manifest.webmanifest): ?a=dzien | wydatek | wyjazd; parametr od razu znika z adresu */
function appShortcut() {
  let a = "";
  try {
    const p = new URLSearchParams(location.search);
    a = p.get("a") || "";
    if (!a) return false;
    p.delete("a");
    history.replaceState(null, "", location.pathname + (String(p) ? "?" + p : "") + location.hash);
  } catch (e) {}
  if (RO || !["dzien", "wydatek", "wyjazd"].includes(a)) return false;
  let n = 0;
  const go = () => {
    /* bez wyjazdu w pamięci telefonu czekamy chwilę na dane z konta */
    if (document.getElementById("splash") || (a !== "dzien" && !curTrip() && store.sb && !SY.att && n++ < 24)) return setTimeout(go, 250);
    if (a === "dzien") return openQuickVisit();
    const t = curTrip();
    if (t) goTrip(t);
    else {
      show("wyjazdy");
      toast("Nie masz teraz aktywnego wyjazdu");
    }
    if (a === "wydatek" && allTrips().length) openQuickCost(t ? { tid: t.id } : {});
  };
  setTimeout(go, 300);
  return true;
}
