/* === Ustawienia (stopka #PRZED-PUBLIKACJĄ), wycieczka po aplikacji === */
function instSettingsHtml() {
  if (location.protocol.indexOf("http") !== 0) return "";
  const head = `<div class="sh">Aplikacja</div><div class="sbox">`;
  if (isStandalone()) return head + `<div class="small">Aplikacja jest zainstalowana ✓</div></div>`;
  return (
    head +
    (instPrompt
      ? `<button class="btn pri" id="instset" style="width:100%;margin-bottom:6px">${IC.phone} ${instEnv().desk ? "Zainstaluj jako aplikację" : "Dodaj do ekranu głównego"}</button>`
      : "") +
    `<div class="small" id="instmsg">${instStepsHtml()}</div></div>`
  );
}
/* kolor przycisków do wyboru: osobne palety zimy i lata, każdy kolor ma własny odcień dla trybu jasnego i ciemnego [klucz, nazwa, jasny, ciemny] (localStorage skibeen.acc.w/s) */
const ACCM = {
  w: [
    ["", "Błękit", ["#1a73cf", "#2457b8"], ["#6fd0ff", "#4f8ef7"]],
    ["ice", "Lodowiec", ["#097d9b", "#0b6f93"], ["#7fe3ee", "#39b8d2"]],
    ["pine", "Świerk", ["#23806b", "#176253"], ["#7adbbd", "#42ad92"]],
    ["navy", "Granat", ["#3a55a8", "#283d82"], ["#9db1ff", "#6c85e4"]],
    ["dawn", "Zorza", ["#ba4e74", "#9d3a61"], ["#ffa3c0", "#e07795"]],
    ["plum", "Fiolet", ["#7559b6", "#584197"], ["#bda8ff", "#9179e4"]]
  ],
  s: [
    ["", "Ziemia", ["#94623a", "#7d5130"], ["#dcb48a", "#ab7a52"]],
    ["green", "Las", ["#4e7e55", "#3b6643"], ["#a3d29c", "#71a971"]],
    ["moss", "Mech", ["#767637", "#676731"], ["#cccc80", "#a3a358"]],
    ["clay", "Terakota", ["#a95f43", "#9e5238"], ["#eda78a", "#c9775b"]],
    ["honey", "Miód", ["#906b26", "#9a7121"], ["#eec76f", "#c99d41"]],
    ["lake", "Jezioro", ["#3b7d84", "#2e666d"], ["#92d0d3", "#5fa5ab"]]
  ]
};
const accKey = (m = MODE) => {
  try {
    const k = localStorage.getItem("skibeen.acc." + m) || "";
    return ACCM[m].some(o => o[0] === k) ? k : "";
  } catch (e) {
    return "";
  }
};
/* zmienne CSS koloru przycisków z wpisu ACCM (jasny albo ciemny motyw) */
function accVars(o, light) {
  const mix = (h, k) =>
      "#" +
      [1, 3, 5]
        .map(i =>
          Math.round(parseInt(h.substr(i, 2), 16) * (1 - k) + 255 * k)
            .toString(16)
            .padStart(2, "0")
        )
        .join(""),
    rgba = (h, a) => "rgba(" + [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)).join(",") + "," + a + ")",
    [c, c2] = o[light ? 2 : 3];
  return {
    "--accent": c,
    "--accent2": c2,
    "--grad": "linear-gradient(135deg," + (light ? mix(c, 0.16) + "," + c2 : c + "," + c2) + ")",
    "--accentbg": rgba(c, 0.12),
    "--ctryf": rgba(c, 0.2),
    "--ctrys": rgba(c, 0.55)
  };
}
function applyAccent() {
  const b = document.body,
    k = accKey(),
    v = accVars(
      ACCM[MODE].find(x => x[0] === k),
      b.classList.contains("light")
    );
  Object.entries(v).forEach(([p, x]) => (k ? b.style.setProperty(p, x) : b.style.removeProperty(p)));
}
function accDots(m) {
  const t = document.body.classList.contains("light") ? 2 : 3;
  return `<div class="accdots">${ACCM[m]
    .map(
      o =>
        `<button type="button" data-a="${o[0]}" class="${accKey(m) === o[0] ? "on" : ""}" aria-pressed="${accKey(m) === o[0]}" aria-label="${tr(o[1])}" title="${tr(o[1])}" style="--c1:${o[t][0]};--c2:${o[t][1]}"></button>`
    )
    .join("")}</div>`;
}
/* rząd zimowy i letni z nazwą wybranego koloru pod spodem */
const accRows = () =>
  ["w", "s"]
    .map(
      m =>
        `<div class="lkrow" data-m="${m}"><div class="lklab">${tr(m === "w" ? "Zima" : "Lato")}</div>${accDots(m)}<div class="lkname">${tr(ACCM[m].find(o => o[0] === accKey(m))[1])}</div></div>`
    )
    .join("");
/* podgląd na stronie „Wygląd”: liczby nagłówka, grań i dwa przyciski w kolorze wybranego trybu (także tego, który nie jest włączony) */
function lkDraw(m) {
  const e = $("lkprev");
  if (!e) return;
  const light = document.body.classList.contains("light"),
    W = m === "w",
    T = W ? WINTER : SUMMER,
    V = W ? wVisits : sVisits,
    been = T.R.filter(r => V[r.id] && V[r.id].s === "v"),
    nc = new Set(been.flatMap(r => r.c.split(","))).size,
    plan = T.R.filter(r => V[r.id] && V[r.id].s === "p").length,
    vars = accVars(
      ACCM[m].find(o => o[0] === accKey(m)),
      light
    );
  Object.entries(vars).forEach(([p, x]) => e.style.setProperty(p, x));
  e.style.setProperty("--acctx", light ? `color-mix(in srgb,${vars["--accent"]} 86%,black)` : vars["--accent"]);
  e.innerHTML = `<div class="hstats"><div><b>${been.length}</b><small>z ${T.R.length} ${W ? "ośrodków" : "miejsc"}</small></div><div><b>${nc}</b><small>${plur(nc, "kraj", "kraje", "krajów")}</small></div><div><b>${plan}</b><small>w planach</small></div></div>
    <svg class="lkr" viewBox="0 0 400 40" preserveAspectRatio="none"><path opacity=".16" d="M0 40V24L34 12 52 18 92 4 126 20 150 15 196 30 232 10 252 16 280 2 322 22 346 16 400 26V40Z"/><path opacity=".24" d="M0 40V34L44 22 70 30 118 18 160 34 206 24 244 36 300 20 338 32 372 24 400 34V40Z"/></svg>
    <div class="lkbtns"><span class="btn pri">Gotowe</span><span class="fc2 on">Byłem</span></div>`;
}
function langBar() {
  return `<div class="slang" role="group" aria-label="Język / Language">${["pl", "en", "de", "it"]
    .map(l => `<button type="button" data-l="${l}" aria-pressed="${l === LANG}">${l.toUpperCase()}</button>`)
    .join("")}</div>`;
}
/* po zmianie języka (przeładowanie) wróć do ustawień */
function reopenSettings() {
  let v = "";
  try {
    v = sessionStorage.getItem("skibeen.reopen") || "";
    sessionStorage.removeItem("skibeen.reopen");
  } catch (e) {}
  if (!v) return;
  let n = 0;
  const go = () => (v === "out" || store.authed || store.mode === "sb" || ++n > 40 ? openAccount() : setTimeout(go, 150));
  setTimeout(go, 150);
}
function settingsCard() {
  const on = !!(SBC && window.supabase && (store.mode === "sb" || !!store.authed)),
    row = (id, ic, t, x) =>
      `<button type="button" class="setrow" id="${id}"${x || ""}><span class="sri">${ic}</span><span class="srt">${t}</span><span class="sra">›</span></button>`;
  return `<div class="card setc">${SBC && window.supabase ? "" : '<button type="button" class="ovx" aria-label="Zamknij">✕</button>'}<h3>Ustawienia</h3>${SBC && window.supabase ? "" : langBar()}<div id="lookbox"><div class="sh">Wygląd</div><div class="sbox"><div id="lkprev" class="lkprev" aria-hidden="true"></div><div id="accsw">${accRows()}</div><div class="small lkhint">Kolor i motyw zmienisz też bez ustawień: przytrzymaj przełącznik zima/lato u góry.</div><div class="fld"><label>MOTYW</label><div class="seg big" id="themeseg"><button data-v="auto">Jak w systemie</button><button data-v="light">Jasny</button><button data-v="dark">Ciemny</button></div></div><div class="fld"><label>WIDOK OŚRODKA (ZIMA)</label><div class="seg" id="spseg"><button type="button" data-v="c">Klasyczny</button><button type="button" data-v="skipass">Skipass (test)</button></div></div><button type="button" class="swrow" id="dayopen" role="switch" aria-checked="${localStorage.getItem("sht_dayoff") !== "1"}"><span><b>W czasie wyjazdu zaczynaj od planu dnia</b><span class="small">Pierwsze otwarcie dnia pokaże dzisiejszy plan zamiast mapy.</span></span><i></i></button>${store.authed && NR_ON ? `<button type="button" class="swrow" id="trksw" role="switch" aria-checked="${!trkOff()}"><span><b>Zapisuj ślady na koncie</b><span class="small">Nagrania widzisz tylko Ty, także na komputerze.</span></span><i></i></button>` : ""}</div></div><div class="sh">Mapa</div><div class="sbox"><div class="seg big" id="mlseg"><button data-v="1">Interaktywna</button><button data-v="0">Klasyczna</button></div><button type="button" class="swrow" id="auto3d" role="switch" aria-checked="${m3mAuto()}"><span><b>3D włącza się samo</b><span class="small">Po przybliżeniu mapa sama pokazuje góry w 3D.</span></span><i></i></button><button type="button" class="swrow" id="litesw" role="switch" aria-checked="${liteLevel() > 0}"><span><b>Lżejsza mapa</b><span class="small">Włącza się sama, gdy mapa się przycina.</span></span><i></i></button>${store.admin ? `<button type="button" class="swrow" id="fpssw" role="switch" aria-checked="${FPS.on}"><span><b>Miernik płynności</b><span class="small">Tylko admin: klatki przy każdym ruchu, raport do skopiowania.</span></span><i></i></button>` : ""}<div class="small" style="margin-top:6px">Interaktywna ma kontury lądów, nazwy jezior i cieniowanie gór po przybliżeniu. Jeśli przycina albo się psuje, wróć do klasycznej.</div></div><div class="sh">Narzędzia i dane</div><div><div class="setlist">${row("tourbtn", IC.flag, "Pełny przewodnik")}${row("hibtn", IC.cal, "Import danych")}${row("exgpx", IC.dl || "⤓", "Eksport GPX")}${row("exkml", IC.dl || "⤓", "Eksport KML (Google My Maps)")}${row("exjson", IC.dl || "⤓", "Pobierz moje dane (JSON)")}${row("bugbtn", IC.tool, "Zgłoś błąd lub pomysł")}${on ? row("lrfsh", "↻", "Odśwież dane z konta") : ""}${on && store.admin ? row("ladm", IC.tool, "Panel admina (statystyki, zgłoszenia)") + row("lpins", IC.pin, "Pinezki punktów") + row("lai", IC.chat, "Co polecasz? (czat testowy)") : ""}</div><div class="small" id="exmsg" style="margin-top:6px"></div></div>${instSettingsHtml()}${on ? `<div class="setout"><button type="button" class="btn bad" id="lout">Wyloguj</button><button type="button" class="setdel" id="ldel">Usuń konto…</button></div>` : ""}<button type="button" class="btn" id="lclose" style="width:100%;margin-top:12px">Zamknij</button><div class="small" style="margin-top:12px;text-align:center"><a href="prawne/#regulamin" target="_blank" rel="noopener">Regulamin</a> · <a href="prawne/#prywatnosc" target="_blank" rel="noopener">Polityka prywatności</a> · <a href="prawne/#zrodla" target="_blank" rel="noopener">Źródła danych</a></div><div class="small" style="opacity:.55;margin-top:6px;text-align:center">Wersja ${APPV}</div></div>`;
}
/* lista źródeł mapy (przycisk #mattr w rogu); pełna: prawne/#zrodla */
function openMapSources() {
  const L = [
    ["https://www.openstreetmap.org/copyright", "© współtwórcy OpenStreetMap", "Dane mapy, licencja ODbL"],
    ["https://openmaptiles.org", "© OpenMapTiles · OpenFreeMap", "Kafelki mapy"],
    ["https://openskimap.org", "OpenSkiMap", "Trasy i wyciągi"],
    ["https://mapterhorn.com/attribution", "© Mapterhorn", "Ukształtowanie terenu"],
    ["prawne/#zrodla", "Wszystkie źródła i licencje", ""]
  ];
  ovBox().innerHTML = `<div class="card" style="width:min(420px,94vw)"><h3>Źródła mapy</h3><div class="acl">${L.map(
    ([u, a, b]) => `<a class="aci" href="${u}" target="_blank" rel="noopener"><span><b>${a}</b>${b ? `<small>${b}</small>` : ""}</span></a>`
  ).join("")}</div><button class="btn" id="srclose" style="width:100%;margin-top:14px">Zamknij</button></div>`;
  $("srclose").onclick = closeAccount;
}
let SETBK = null;
const setSnap = b => ({ top: b.scrollTop });
/* każde okno: ✕ w rogu zamiast „Zamknij”/„Anuluj” na dole; wygląd to klasa .okw w app.css */
const OV_X = "#lclose,#srclose,#bcl,#sclose,#hiclose,#aix,#bgc,#outx0,#outatx,#hrc,#rcx,#mgx,#qsx,#qvx,#qcx.okc,#outc";
/* rząd pigułek w oknie: przy otwarciu wybrana wjeżdża do widoku, potem rząd stoi, gdzie go zostawiono */
function pillShow(c) {
  c.querySelectorAll(".fchips,.tspl,.fchs>div").forEach(r => {
    if (r._seen || !r.clientWidth) return;
    r._seen = 1;
    const on = r.querySelector(".on,.pri,[aria-pressed=true],:checked");
    if (!on) return;
    const k = [...r.children].find(x => x.contains(on)),
      a = k.getBoundingClientRect(),
      b = r.getBoundingClientRect();
    if (a.right > b.right - 8 || a.left < b.left) r.scrollLeft += a.left - b.left - parseFloat(getComputedStyle(r).paddingLeft);
  });
}
function ovDress(ov) {
  /* rodzaj okna: formularz od dołu (.ok-form), duże rzeczy całą stroną (.ok-str); przycisk główny przyklejony na dole */
  ov.classList.toggle("okbot", !!ov.querySelector(":scope>.card.ok-form:not(.fcard)"));
  ov.classList.toggle("okpg", !!ov.querySelector(":scope>.card.ok-str:not(.fcard)"));
  ov.querySelectorAll(":scope>.card:is(.ok-form,.ok-str):not(.fcard):not(.mfm)").forEach(okFoot);
  ov.querySelectorAll(":scope>.card:not(.fcard)").forEach(c => {
    requestAnimationFrame(() => pillShow(c));
    if (!c._pills) c.addEventListener("click", e => e.target.closest(".mfh,summary") && requestAnimationFrame(() => pillShow(c)));
    c._pills = 1;
  });
  ov.querySelectorAll(":scope>.card:not(.fcard):not(.rtv):not(.odw):not(.hmc)").forEach(c => {
    c.classList.add("okw");
    if (c.querySelector(":scope>.okx")) return;
    const x = c.querySelector(OV_X),
      b = document.createElement("button");
    if (x) x.classList.add("okh");
    b.type = "button";
    b.className = "ovx okx";
    b.setAttribute("aria-label", tr("Zamknij"));
    if (c.classList.contains("ok-str")) {
      b.classList.add("okbk"); /* cała strona: strzałka z lewej zamiast ✕ */
      b.innerHTML = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>`;
      b.setAttribute("aria-label", tr("Wróć"));
    } else b.textContent = "✕";
    b.onclick = () => {
      const t = c.querySelector(OV_X) || c.querySelector("#teok,#cvok");
      t ? t.click() : closeAccount();
    };
    c.prepend(b);
  });
}
/* okno należące do wyjazdu: na górze jego okładka, tytuł na niej; ponowne wywołanie tylko odświeża rysunek */
function ovCover(t) {
  const c = document.querySelector("#acctov>.card");
  if (!c) return;
  let b = c.querySelector(":scope>.okb");
  if (!b) {
    b = document.createElement("div");
    b.className = "okb";
    b.innerHTML = '<div class="tpca"></div>';
    const h = c.querySelector(":scope>h3"),
      s = h.nextElementSibling;
    b.append(h);
    if (s && s.matches(".sub")) b.append(s);
    c.prepend(b);
    c.classList.add("okc");
  }
  tripArt(t, b);
}
/* przycisk główny formularza (albo jego rząd z „Anuluj”) przykleja się do dołu okna */
function okFoot(c) {
  const p = [...c.querySelectorAll(".btn.pri:not(.sm):not(.fch)")]
    .filter(b => !(b.previousElementSibling && b.previousElementSibling.matches("input,.lin,.dd")))
    .pop();
  if (!p) return;
  const up = p.parentElement,
    row = up !== c && [...up.children].every(x => x.matches("button,a.btn")) ? up : p;
  if (row.parentElement !== c) return;
  if (row !== p) return row.classList.add("okft");
  /* sam przycisk (i drobne linki pod nim) dostaje stopkę z tłem, żeby treść pod nim nie prześwitywała */
  const tail = [];
  for (let n = row.nextElementSibling; n; n = n.nextElementSibling) tail.push(n);
  if (tail.length > 2 || !tail.every(x => x.matches("button,a,small,.sub"))) return;
  const f = document.createElement("div");
  f.className = "okft";
  row.before(f);
  f.append(row, ...tail);
}
function ovBox() {
  let ov = $("acctov");
  if (!ov) {
    ov = document.createElement("div");
    ov.id = "acctov";
    document.body.append(ov);
    new MutationObserver(() => ovDress(ov)).observe(ov, { childList: true, subtree: true });
    ov.addEventListener("click", e => {
      if (e.target === ov) closeAccount();
    });
  }
  clearTimeout(closeAccount._t);
  /* okno otwierane z ustawień: zapamiętaj ich przewinięcie i rozwinięte sekcje, closeAccount tam wróci (leaveAccount wychodzi całkiem) */
  if (SOC.ov === "account") {
    const b = ov.querySelector(".setf .fbody");
    if (b && ov.style.display === "flex") {
      SETBK = setSnap(b);
      SOC.ov = "";
    }
  }
  ov.classList.remove("full");
  const fresh = ov.style.display !== "flex" || ov.classList.contains("out");
  ov.classList.remove("out");
  ov.style.display = "flex";
  ov.style.flexDirection = "column";
  ov.style.alignItems = "center";
  if (fresh) {
    SETBK = null;
    ov.classList.remove("in");
    void ov.offsetWidth;
    ov.classList.add("in");
  }
  lwSync();
  return ov;
}
const tripsPre = () => {
  tripOpen = null;
  renderTrips();
};
function tourDemo() {
  const W = MODE === "w",
    iso = k => {
      const d = new Date();
      d.setDate(d.getDate() + k);
      return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    };
  const pool = R.filter(r => r.y != null && (W || (r.hikes || []).some(h => !h.del))).sort((x, y) => y.k - x.k),
    b0 = pool[0];
  const near = pool.filter(r => r !== b0 && km2(b0, r) < 60).slice(0, 3),
    far = pool.find(r => km2(b0, r) > 120);
  const mkI = (r, day, v, cm) => {
    const h = W ? null : (r.hikes || []).find(z => !z.del);
    return { id: newTripId(), p: r.id, n: W ? r.n : h.n, m: W ? "w" : undefined, day, by: "test2", v, cm: cm || [] };
  };
  const items = [];
  if (b0 && !W) items.push(mkI(b0, 1, { test1: 1, test2: 1, test3: 1 }, [{ u: "test3", t: W ? "Tu jest najlepszy śnieg!" : "Ten szlak koniecznie!" }]));
  if (near[0]) items.push(mkI(near[0], 1, { test1: 1, test3: -1 }));
  if (near[1]) items.push(mkI(near[1], W ? 0 : 2, { test2: 1 }));
  if (far && !W) items.push(mkI(far, 3, {}));
  if (near[2]) items.push(mkI(near[2], 0, { test1: 1, test2: 1 }));
  const cs = [
    { id: newTripId(), w: "Nocleg", a: 1260, cu: "PLN", by: "test1", at: Date.now() },
    { id: newTripId(), w: W ? "Skipassy" : "Bilety i parking", a: 96, cu: "EUR", fr: 4.3, by: "test2", sp: ["test1", "test2"], at: Date.now() },
    { id: newTripId(), w: W ? "Obiad na stoku" : "Obiad w schronisku", a: 78, cu: "CHF", fr: 4.6, by: "test3", at: Date.now() }
  ];
  return {
    id: "tour-demo",
    name: "Przykładowy wyjazd",
    from: iso(3),
    to: iso(5),
    note: "Nocleg w pensjonacie, dojazd dwoma autami.",
    items,
    dn: { 1: "Wyjście o 7:00, śniadanie wcześniej." },
    costs: cs,
    pack: [
      { id: newTripId(), n: "Rezerwacja noclegu", ok: true, who: "test1" },
      { id: newTripId(), n: "Ubezpieczenie", ok: false, who: "test3" }
    ],
    shop: [
      { id: newTripId(), n: "Makaron", ok: true },
      { id: newTripId(), n: "Woda i batony", ok: false }
    ],
    settle: [],
    cc: [],
    cur: "zł",
    rt: { EUR: 4.3, CHF: 4.6, USD: 4 },
    rs: { EUR: "m", CHF: "m", USD: "m" },
    rd: Date.now(),
    mode: MODE,
    base: W && b0 ? b0.id : "",
    shared: true,
    owner_name: "test1",
    members: ["test2", "test3"],
    rsvp: { test1: "y", test2: "y", test3: "m" },
    demo: true
  };
}
function tourDot() {
  const m = $("map").getBoundingClientRect(),
    cx = innerWidth / 2,
    cy = (m.top + m.bottom) / 2;
  let best = null,
    bd = 1e9;
  dots.forEach(d => {
    const q = d.c.getBoundingClientRect();
    if (q.width < 1) return;
    const x = q.left + q.width / 2,
      y = q.top + q.height / 2;
    if (x < 40 || x > innerWidth - 40 || y < m.top + 110 || y > m.bottom - 90) return;
    const dd = Math.hypot(x - cx, y - cy);
    if (dd < bd) {
      bd = dd;
      best = d;
    }
  });
  return best;
}
const TOUR = [
  { t: "Witaj", x: "Pokażę to, czego nie widać na pierwszy rzut oka, przede wszystkim planer wyjazdów. Możesz pominąć w każdej chwili." },
  {
    v: "mapa",
    kr: 1,
    s: "#mode",
    t: "Zima i lato",
    x: "Ten przełącznik zmienia tryb: <b>Skied there</b> to ośrodki narciarskie zimą, <b>Hiked there</b> to miejsca i szlaki górskie latem. Każdy tryb ma własną mapę, listę, statystyki i oceny."
  },
  {
    v: "mapa",
    kr: 1,
    s: ".legend",
    t: "Legenda to przełącznik",
    x: "Zielony to miejsca, w których byłeś, żółty to planowane, niebieski to jeszcze nie. <b>Kliknij kolor w legendzie, żeby ukryć albo pokazać punkty tego rodzaju</b>, na przykład tylko Twoje plany albo same nieodwiedzone."
  },
  {
    v: "mapa",
    kr: 1,
    tip: "karta",
    sh: 1,
    pre: () => {
      TOURSA = showAll;
      showAll = true;
      mapRefresh();
      setTimeout(() => {
        if (!$("tour")) return;
        const d = tourDot(),
          r = d ? d.r : R.filter(z => z.y != null).sort((x, y) => y.k - x.k)[0];
        if (r) openSheet(r.id);
      }, 250);
    },
    el: () => {
      const sh = $("sheet");
      if (!sh || sh.style.display !== "block") return null;
      const q = sh.getBoundingClientRect(),
        f = sh.firstElementChild,
        ti = sh.querySelector("#sstat,.two") || sh.querySelector(".tiles"),
        top = Math.max(q.top + 8, f ? f.getBoundingClientRect().top - 6 : q.top + 14),
        bot = Math.min(q.bottom - 8, ti ? ti.getBoundingClientRect().bottom + 6 : top + 250),
        l = q.left + 10,
        r = q.right - 10;
      return { getBoundingClientRect: () => ({ left: l, top, right: r, bottom: bot, width: r - l, height: bot - top }) };
    },
    pad: 6,
    t: "Karta miejsca",
    x: "Dotknij kropki na mapie, a otworzy się karta miejsca: tu zaznaczysz wizytę lub plan, ocenisz miejsce, odhaczysz szlaki i przeczytasz opinie innych."
  },
  {
    v: "mapa",
    kr: 1,
    pre: () => openMapFilters(),
    s: ".mfm .mfgp",
    t: "Filtry mapy",
    x: "Kraj, ocena, wielkość, pogoda i inne. <b>Widok mapy</b> przełącza: zwykły, znajomi (gdzie byli i co planują) i trzeci, który zostawiam Tobie do odkrycia."
  },
  {
    v: "wyjazdy",
    kr: 1,
    tip: "plany",
    xk: "Planer wyjazdów. Dodajesz nowy wyjazd, a w środku układasz cele w dni, liczysz koszty i robisz listę zakupów.",
    s: '#nav button[data-t="plany"]',
    t: "Wyjazdy",
    x: "Planer wyjazdów. Dodajesz nowy wyjazd, a w środku układasz cele w dni, liczysz koszty i robisz listę zakupów. Pokażę to na przykładowym wyjeździe."
  },
  {
    v: "pakowanie",
    s: "#v-pakowanie .mtabs .on",
    t: "Listy pakowania",
    x: "Stałe listy rzeczy do zabrania. Przygotowujesz je raz i odhaczasz, co już masz, zamiast robić notatki za każdym razem."
  },
  {
    v: "wyjazdy",
    demo: 1,
    tip: "wyjazd",
    s: '.pday[data-d="1"]',
    t: "Cele w dniach",
    x: "To przykładowy wyjazd, nic się z niego nie zapisuje. Dotknij celu, żeby zobaczyć pogodę i komentarze albo przenieść go na inny dzień. Cele bez dnia czekają na dole w sekcji Do ustalenia."
  },
  {
    v: "wyjazdy",
    demo: 1,
    s: "#tpc",
    t: "Okładka i uczestnicy",
    x: "Ołówek zmienia nazwę, daty i okładkę. Kółka w rogu to uczestnicy: zapraszasz tam znajomych po nicku, widzą ten sam plan i mogą go edytować."
  },
  {
    v: "wyjazdy",
    demo: 1,
    k: 1,
    tip: "koszty",
    s: ".kze",
    t: "Wydatki",
    x: "Wydatki możesz rozliczać w różnych walutach, a kursy same pobierają się z internetu. Przy każdym widać, kto zapłacił i na kogo się dzieli. Swoje wydatki edytujesz lub usuwasz, a nowy dodasz pod listą."
  },
  {
    v: "wyjazdy",
    demo: 1,
    k: 1,
    s: ".kzr",
    t: "Rozliczenie",
    x: "Aplikacja sama liczy, kto komu ile oddaje. Gdy ktoś odda pieniądze, klika Oddane i dług znika z listy."
  },
  {
    v: "wyjazdy",
    demo: 1,
    k: 1,
    s: ".kzb",
    t: "Do kupienia",
    x: "Dodajesz rzeczy do kupienia w sklepie. Po odhaczeniu wpisujesz, ile kosztowały, i od razu trafiają do wydatków i rozliczenia."
  },
  {
    v: "wyjazdy",
    demo: 1,
    s: ".tcur",
    t: "Aktywny wyjazd",
    x: "Wyjazd w trakcie swojego terminu staje się aktywny sam, a tutaj możesz ustawić to ręcznie. Aktywny wyjazd ma w rogu ekranu własny przycisk: otwiera wyjazd, dodaje wydatek albo rzecz do kupienia."
  },
  {
    v: "wyjscia",
    cond: () => !RO && typeof outOn === "function" && outOn(),
    s: "#v-wyjscia .mtabs .on",
    t: "Wyjścia",
    x: () =>
      MODE === "s"
        ? "Wyjście to jednodniowa wyprawa na <b>konkretny szlak</b>. Tworzysz własne albo znajdujesz cudze i dołączasz od razu lub po akceptacji organizatora. Jest czat i punkt zbiórki."
        : "Wyjście to jednodniowy wypad w wybrane miejsce. Tworzysz własne albo znajdujesz cudze i dołączasz od razu lub po akceptacji organizatora. Jest czat i punkt zbiórki."
  },
  {
    v: "tier",
    tip: "tier",
    s: '#nav button[data-t="tier"]',
    t: "Tier lista",
    x: () => (MODE === "s" ? "Przeciągnij przebyte szlaki do poziomów od S do D." : "Przeciągnij odwiedzone ośrodki do poziomów od S do D.")
  },
  { v: "mapa", s: "#frbtn", t: "Znajomi", x: "Dodaj znajomych po nicku. Dzięki temu działa tryb znajomi, a w wyjazdach możesz planować razem z nimi." },
  { v: "statystyki", s: '#nav button[data-t="staty"]', t: "Staty", x: "Podsumowanie Twoich miejsc, krajów i szlaków oraz rankingi tego, co zaznaczyłeś." },
  {
    v: "ranking",
    cond: () => SBC && store && store.sb && !RO,
    s: "#v-ranking .rks-kinds",
    t: "Ranking społeczności",
    x: () =>
      MODE === "s"
        ? "Rankingi wszystkich użytkowników: gdzie ludzie najczęściej byli, gdzie chcą jechać i co jest najwyżej oceniane. Latem jest tam nawet ranking szarlotek ze schronisk."
        : "Rankingi wszystkich użytkowników: gdzie ludzie najczęściej byli, gdzie chcą jechać i co jest najwyżej oceniane."
  },
  {
    only: "w",
    pre: () => {
      openSettings();
      setGo("data");
    },
    s: "#hibtn",
    t: "Import danych",
    x: () =>
      hiAndroid()
        ? "W profilu, w sekcji Ustawienia, wczytasz dni narciarskie z plików GPX (np. ze Ski Tracks lub Slopes). Ośrodki rozpoznają się po trasie GPS, a przed zapisem widzisz podgląd."
        : "W profilu, w sekcji Ustawienia, wczytasz dni narciarskie z eksportu Apple Health (<b>export.zip</b>, np. z aplikacji Ski Tracks). Plik czyta tylko Twoja przeglądarka. Ośrodki rozpoznają się po nazwie lub trasie GPS, kolejne dni sklejają się w jedną wizytę, a przed zapisem widzisz podgląd."
  }
];
/* dymek przy pierwszym wejściu w ekran: bez przyciemnienia, znika po stuknięciu gdziekolwiek; każdy raz (skibeen.tip.<nazwa>), najwyżej jeden na uruchomienie */
const TIPS = {
  karta: ["#sheet #sstat, #sheet .two", "Karta miejsca", "Tu zaznaczysz wizytę lub plan, ocenisz miejsce, odhaczysz szlaki i przeczytasz opinie innych."],
  plany: [
    '#nav button[data-t="plany"]',
    "Wyjazdy",
    "Planer wyjazdów. Dodajesz nowy wyjazd, a w środku układasz cele w dni, liczysz koszty i robisz listę zakupów."
  ],
  wyjazd: [
    "#trips .pday",
    "Cele w dniach",
    "Dotknij celu, żeby zobaczyć pogodę i komentarze albo przenieść go na inny dzień. Cele bez dnia czekają na dole w sekcji Do ustalenia."
  ],
  koszty: [
    "#trips .kze",
    "Wydatki",
    "Wydatki możesz rozliczać w różnych walutach, a kursy same pobierają się z internetu. Przy każdym widać, kto zapłacił i na kogo się dzieli."
  ],
  tier: [
    '#nav button[data-t="tier"]',
    "Tier lista",
    () => (MODE === "s" ? "Przeciągnij przebyte szlaki do poziomów od S do D." : "Przeciągnij odwiedzone ośrodki do poziomów od S do D.")
  ]
};
let tipDone = false;
const tipSeen = n => {
  try {
    localStorage.setItem("skibeen.tip." + n, "1");
  } catch (e) {}
};
function tipHide() {
  const t = $("tip");
  if (!t) return;
  t.remove();
  removeEventListener("pointerdown", tipHide, true);
  removeEventListener("scroll", tipHide, true);
}
function tip(name) {
  try {
    if (tipDone || RO || localStorage.getItem("skibeen.tip." + name)) return;
  } catch (e) {
    return;
  }
  clearTimeout(tip._t);
  tip._t = setTimeout(() => {
    const [sel, title, text] = TIPS[name],
      el = document.querySelector(sel),
      q = el && el.getBoundingClientRect(),
      ov = $("acctov");
    if (tipDone || !q || !q.width || q.bottom < 0 || q.top > innerHeight - 40) return;
    if ($("tour") || $("tourask") || $("splash") || $("appdlg") || (ov && ov.style.display === "flex")) return;
    tipDone = true;
    tipSeen(name);
    const b = document.createElement("div");
    b.id = "tip";
    b.setAttribute("role", "status");
    b.innerHTML = `<b>${title}</b><span>${typeof text === "function" ? text() : text}</span>`;
    document.body.append(b);
    const w = b.offsetWidth,
      h = b.offsetHeight,
      x = Math.max(10, Math.min(innerWidth - w - 10, q.left + q.width / 2 - w / 2)),
      up = q.bottom + h + 14 > innerHeight;
    b.classList.toggle("up", up);
    b.style.left = x + "px";
    b.style.top = (up ? q.top - h - 10 : q.bottom + 10) + "px";
    b.style.setProperty("--ax", Math.max(12, Math.min(w - 22, q.left + q.width / 2 - x - 5)) + "px");
    addEventListener("pointerdown", tipHide, true);
    addEventListener("scroll", tipHide, true);
  }, 800);
}
/* force = na życzenie; full = wszystkie kroki (Ustawienia → Pomoc), inaczej tylko te z kr */
function startTour(force, full) {
  const STEPS = TOUR.filter(q => (full || q.kr) && (!q.only || q.only === MODE) && (!q.cond || q.cond())).map(q => (!full && q.xk ? { ...q, x: q.xk } : q));
  try {
    if (!force && (localStorage.getItem("skibeen.tour") === "1" || RO || Object.keys(wVisits).length + Object.keys(sVisits).length)) return;
  } catch (e) {}
  if ($("tour")) return;
  tipHide();
  tipDone = true; // po przewodniku w tym uruchomieniu bez dymków
  STEPS.forEach(q => q.tip && tipSeen(q.tip));
  let i = 0;
  const ov = document.createElement("div");
  ov.id = "tour";
  ov.style.cssText = "position:fixed;inset:0;z-index:9998";
  const hole = document.createElement("div"),
    card = document.createElement("div");
  hole.className = "tourhole";
  card.className = "card tourcard";
  const dim = [0, 1, 2, 3].map(() => {
    const d = document.createElement("div");
    d.className = "tourdim";
    return d;
  });
  const DIMC = "rgba(5,10,20,.78)",
    crn = [["12px 12px"], ["0 12px"], ["12px 0"], ["0 0"]].map(g => {
      const d = document.createElement("div");
      d.className = "tourcr";
      d.style.background = `radial-gradient(circle at ${g[0]}, transparent 11.5px, ${DIMC} 12px)`;
      return d;
    });
  ov.append(...dim, ...crn, hole, card);
  /* jedna animacja w rAF: ściemnienie, rogi wycięcia, ramka i karta w tej samej klatce (bez rozjazdu czasowego) */
  const cur = { l: innerWidth / 2, t: innerHeight / 2, r: innerWidth / 2, b: innerHeight / 2, cx: 0, cy: 0 };
  let raf = 0;
  const apply = o => {
    const W = innerWidth,
      H = innerHeight,
      l = Math.max(0, Math.min(W, o.l)),
      t2 = Math.max(0, Math.min(H, o.t)),
      rg = Math.max(l, Math.min(W, o.r)),
      b = Math.max(t2, Math.min(H, o.b)),
      R = Math.max(0, Math.min(12, (rg - l) / 2, (b - t2) / 2)),
      q = R / 12;
    dim[0].style.transform = `scale(${W},${t2 || 0.001})`;
    dim[1].style.transform = `translate3d(0,${b}px,0) scale(${W},${H - b + 300})`;
    dim[2].style.transform = `translate3d(0,${t2}px,0) scale(${l || 0.001},${b - t2 || 0.001})`;
    dim[3].style.transform = `translate3d(${rg}px,${t2}px,0) scale(${W - rg || 0.001},${b - t2 || 0.001})`;
    const pos = [
      [l, t2],
      [rg - R, t2],
      [l, b - R],
      [rg - R, b - R]
    ];
    crn.forEach((c, k) => {
      c.style.transform = `translate3d(${pos[k][0]}px,${pos[k][1]}px,0) scale(${q})`;
      c.style.visibility = R < 2 ? "hidden" : "visible";
    });
    const hs = hole.style;
    hs.left = l + "px";
    hs.top = t2 + "px";
    hs.width = rg - l + "px";
    hs.height = b - t2 + "px";
    hs.borderRadius = R + "px";
    card.style.transform = `translate3d(${o.cx}px,${o.cy}px,0)`;
  };
  const setHole = (l, t2, rg, b, now, cx, cy) => {
    cancelAnimationFrame(raf);
    const from = { ...cur },
      to = { l, t: t2, r: rg, b, cx: cx == null ? cur.cx : cx, cy: cy == null ? cur.cy : cy };
    const dur = now || (window.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches) ? 0 : 260,
      t0 = performance.now();
    const step = ts => {
      const k = dur ? Math.min(1, (ts - t0) / dur) : 1,
        e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      for (const key in to) cur[key] = from[key] + (to[key] - from[key]) * e;
      apply(cur);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    step(t0);
  };
  setHole(innerWidth / 2, innerHeight / 2, innerWidth / 2, innerHeight / 2, true);
  setTimeout(() => {
    try {
      syncBars();
    } catch (e) {}
  }, 0);
  const end = () => {
    cancelAnimationFrame(raf);
    try {
      localStorage.setItem("skibeen.tour", "1");
    } catch (e) {}
    ov.remove();
    try {
      syncBars();
    } catch (e) {}
    if (TOURSA !== null) {
      showAll = TOURSA;
      TOURSA = null;
      try {
        mapRefresh();
      } catch (e) {}
    }
    TOURDEMO = null;
    TOURME = "";
    tripOpen = null;
    try {
      renderTrips();
    } catch (e) {}
    try {
      if (curId) closeSheet();
    } catch (e) {}
    try {
      leaveAccount();
      show("mapa");
      updateFab();
    } catch (e) {}
    try {
      instAfterOnboarding();
    } catch (e) {}
  };
  const draw = () => {
    const t = STEPS[i],
      last = i === STEPS.length - 1,
      W = innerWidth,
      H = innerHeight;
    try {
      leaveAccount();
    } catch (e) {}
    if (!t.sh) {
      try {
        if (curId) closeSheet();
      } catch (e) {}
    }
    if (TOURSA !== null) {
      showAll = TOURSA;
      TOURSA = null;
      try {
        mapRefresh();
      } catch (e) {}
    }
    TOURDEMO = t.demo ? TOURDEMO || tourDemo() : null;
    TOURME = t.demo ? "test1" : "";
    if (t.v) {
      try {
        show(t.v);
      } catch (e) {}
    }
    if (t.v === "wyjazdy") {
      try {
        if (t.demo) {
          tripOpen = "tour-demo";
          tripTab = t.k ? "k" : "p";
          renderTrips();
        } else tripsPre();
      } catch (e) {}
    } else if (!t.v) {
      tripOpen = null;
    }
    if (t.pre) {
      try {
        t.pre();
      } catch (e) {}
    }
    const place = first => {
      if (!$("tour") || STEPS[i] !== t) return;
      let el = t.el ? t.el() : t.s ? document.querySelector(t.s) : null;
      for (let u = 0; el && u < 4 && el.getBoundingClientRect().width < 4; u++) el = el.parentElement;
      if (el && t.demo && first) {
        const sc = $("v-wyjazdy"),
          rr0 = el.getBoundingClientRect();
        sc.scrollTo({ top: sc.scrollTop + rr0.top - H * 0.25, behavior: "instant" });
      }
      let r = el ? el.getBoundingClientRect() : null;
      if (r && (r.width < 4 || r.height < 4)) r = null;
      const cw = Math.min(330, W - 24),
        cx = r ? r.left + r.width / 2 : W / 2;
      const cl = Math.max(12, Math.min(W - cw - 12, cx - cw / 2));
      const pad = t.pad || 6,
        below = r ? r.top + r.height / 2 < H / 2 : true;
      if (card._t !== t) {
        card._t = t;
        card._sig = null;
        card.innerHTML = `<div class="small" style="margin-bottom:4px;display:flex;justify-content:space-between;align-items:center"><span>${i + 1} / ${STEPS.length}</span>${last ? "" : '<button id="tskip" style="background:none;border:0;color:var(--mute);cursor:pointer;font:inherit;padding:0 0 0 12px">Pomiń</button>'}</div><h3 style="margin:0 0 6px">${typeof t.t === "function" ? t.t() : t.t}</h3><p style="color:var(--mute);margin:0 0 14px;line-height:1.45;font-size:var(--t15)">${tr(typeof t.x === "function" ? t.x() : t.x)}</p><div style="display:flex;gap:8px">${i ? '<button class="btn" id="tourback" style="flex:1">Wstecz</button>' : ""}<button class="btn pri" id="tnext" style="flex:2">${last ? t.btn || "Zaczynamy" : "Dalej"}</button></div><div class="tarrow"></div>`;
        {
          const sk = $("tskip");
          if (sk) sk.onclick = end;
          const bk = $("tourback");
          if (bk)
            bk.onclick = () => {
              if (i > 0) {
                i--;
                draw();
              }
            };
        }
        $("tnext").onclick = () => {
          if (last) end();
          else {
            i++;
            draw();
          }
        };
        card.classList.remove("tfade");
        void card.offsetWidth;
        card.classList.add("tfade");
      }
      card.style.width = cw + "px";
      const ch = card.offsetHeight;
      let top = !r ? (H - ch) / 2 : below ? r.bottom + pad + 16 : r.top - pad - 16 - ch;
      top = Math.max(8, Math.min(H - ch - 8, top));
      const sig = r ? [r.left, r.top, r.right, r.bottom, top, cl] : [0, 0, 0, 0, top, cl];
      if (!first && card._sig && sig.every((v, k2) => Math.abs(v - card._sig[k2]) < 4)) return;
      card._sig = sig;
      const now = !card._placed;
      hole.style.outlineColor = r ? "var(--accent)" : "transparent";
      if (now) card.style.transition = "none";
      card.style.opacity = 1;
      if (r) setHole(r.left - pad, r.top - pad, r.right + pad, r.bottom + pad, now, cl, top);
      else setHole(W / 2, H / 2, W / 2, H / 2, now, cl, top);
      if (now) {
        void card.offsetWidth;
        card.style.transition = "";
        card._placed = true;
      }
      const ar = card.querySelector(".tarrow");
      if (ar) {
        if (!r) ar.style.display = "none";
        else {
          const ax = Math.max(18, Math.min(cw - 30, cx - cl - 6));
          ar.style.cssText = `position:absolute;${below ? "top" : "bottom"}:-7px;left:${ax}px;width:14px;height:14px;background:var(--bg2);transform:rotate(45deg);border:1px solid var(--line);border-${below ? "right" : "left"}:0;border-${below ? "bottom" : "top"}:0`;
        }
      }
    };
    /* czekamy, aż element przestanie się przesuwać (2 stabilne klatki, max 450 ms) i ustawiamy ramkę raz, od razu na miejsce docelowe */
    let prevK = "",
      stable = 0;
    const t00 = performance.now(),
      want = !!(t.el || t.s);
    const probe = () => {
      if (!$("tour") || STEPS[i] !== t) return;
      let e = t.el ? t.el() : t.s ? document.querySelector(t.s) : null;
      const b = e ? e.getBoundingClientRect() : null,
        k = b && b.width > 4 ? [b.left, b.top, b.width, b.height].map(Math.round).join() : "none";
      stable = k === prevK && (k !== "none" || !want) ? stable + 1 : 0;
      prevK = k;
      if (stable >= 2 || performance.now() - t00 > 450) place(true);
      else requestAnimationFrame(probe);
    };
    requestAnimationFrame(probe);
    setTimeout(() => place(false), 900);
  };
  ov._x = end;
  document.body.append(ov);
  draw();
}
function openSettings() {
  openAccount();
}
let lkMode = "w";
function accPick(m, k) {
  try {
    localStorage.setItem("skibeen.acc." + m, k);
  } catch (e) {}
  if (m === MODE) syncBars(); // syncBars nakłada kolor i pasek przeglądarki
}
function bindSettings() {
  {
    const sp = $("spseg");
    if (sp) {
      const mark = () => sp.querySelectorAll("button").forEach(b => b.classList.toggle("on", (b.dataset.v === "skipass") === skipassOn()));
      mark();
      sp.onclick = e => {
        const b = e.target.closest("button");
        if (!b) return;
        try {
          localStorage.setItem("skibeen.sheetview", b.dataset.v);
        } catch (e) {}
        mark();
      };
    }
  }
  {
    const k = $("trksw");
    if (k) k.onclick = async () => (await trkSwitch(), k.setAttribute("aria-checked", String(!trkOff())));
    const d = $("dayopen");
    if (d)
      d.onclick = () => {
        const on = d.getAttribute("aria-checked") !== "true";
        d.setAttribute("aria-checked", on);
        try {
          localStorage.setItem("sht_dayoff", on ? "0" : "1");
        } catch (e) {}
      };
  }
  {
    const d = $("litesw");
    if (d)
      d.onclick = () => {
        const on = d.getAttribute("aria-checked") !== "true";
        d.setAttribute("aria-checked", on);
        liteSet(on ? 3 : 0, true);
        const a = $("auto3d");
        if (a) a.setAttribute("aria-checked", m3mAuto());
      };
  }
  {
    const d = $("fpssw");
    if (d) d.onclick = () => (fpsSet(!FPS.on), d.setAttribute("aria-checked", FPS.on));
  }
  {
    const d = $("auto3d");
    if (d)
      d.onclick = () => {
        const on = d.getAttribute("aria-checked") !== "true";
        d.setAttribute("aria-checked", on);
        try {
          localStorage.setItem("skibeen.ml3dauto", on ? "1" : "0");
        } catch (e) {}
        m3m.skip = false;
        if (ML) m3Chip();
      };
  }
  {
    const sg = $("themeseg");
    if (sg) {
      const cur = () => {
          let v = "light";
          try {
            v = localStorage.getItem("skibeen.theme") || "light";
          } catch (e) {}
          return v;
        },
        mark = () => sg.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.v === cur()));
      mark();
      sg.onclick = e => {
        const b = e.target.closest("button");
        if (!b) return;
        try {
          localStorage.setItem("skibeen.theme", b.dataset.v);
        } catch (e) {}
        applyTheme();
        mark();
        const sw = $("accsw");
        if (sw) sw.innerHTML = accRows();
        lkDraw(lkMode);
      };
    }
  }
  {
    const tb = $("tourbtn");
    if (tb)
      tb.onclick = () => {
        leaveAccount();
        startTour(true, true);
      };
  }
  {
    const bb = $("bugbtn");
    if (bb) bb.onclick = openBugReport;
  }
  {
    const hb = $("hibtn");
    if (hb) hb.onclick = openHealthImport;
  }
  {
    const x = $("exgpx");
    if (x)
      x.onclick = () => saveBlob("ski-been-" + (MODE === "w" ? "zima" : "lato") + ".gpx", new Blob([exportGPX()], { type: "application/gpx+xml" }), $("exmsg"));
  }
  {
    /* kopia wszystkich danych użytkownika (RODO: dostęp i przenoszenie danych) */
    const x = $("exjson");
    if (x)
      x.onclick = () => {
        const d = {
          app: "Mountained",
          version: APPV,
          exported_at: new Date().toISOString(),
          account: store.authed
            ? {
                nick: (store.prof && store.prof.username) || store.name || "",
                email: store.email || "",
                is_public: !(store.prof && store.prof.is_public === false)
              }
            : null,
          winter_visits: wVisits,
          summer_visits: sVisits,
          ski_days: skdMine(),
          following: store.friends || [],
          trips: typeof TRIPS !== "undefined" ? TRIPS : [],
          packing_lists: typeof PACKS !== "undefined" ? PACKS : [],
          trip_covers: typeof TCOV !== "undefined" ? TCOV : {}
        };
        saveBlob("mountained-moje-dane.json", new Blob([JSON.stringify(d, null, 2)], { type: "application/json" }), $("exmsg"));
      };
  }
  {
    const x = $("exkml");
    if (x)
      x.onclick = () =>
        saveBlob(
          "ski-been-" + (MODE === "w" ? "zima" : "lato") + ".kml",
          new Blob([exportKML()], { type: "application/vnd.google-earth.kml+xml" }),
          $("exmsg")
        );
  }
  {
    const a = $("accsw");
    lkMode = MODE;
    lkDraw(lkMode);
    if (a)
      a.onclick = e => {
        const b = e.target.closest("button");
        if (!b) return;
        lkMode = b.closest("[data-m]").dataset.m;
        accPick(lkMode, b.dataset.a);
        a.innerHTML = accRows();
        lkDraw(lkMode);
      };
  }
  document.querySelectorAll("#acctov .ovx").forEach(b => (b.onclick = closeAccount));
  {
    const sg = $("mlseg");
    if (sg) {
      const mark = () => sg.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.v === (mlOn ? "1" : "0")));
      mark();
      sg.onclick = e => {
        const b = e.target.closest("button");
        if (!b) return;
        mlSet(b.dataset.v === "1");
        mark();
      };
    }
  }
  const ib = $("instset");
  if (ib)
    ib.onclick = async () => {
      await doInstall();
      const m = $("instmsg");
      if (!instPrompt && ib) ib.style.display = "none";
    };
  document.querySelectorAll("#acctov .slang2 button").forEach(
    x =>
      (x.onclick = () => {
        if (x.dataset.l === LANG) return;
        try {
          localStorage.setItem("skibeen.lang", x.dataset.l);
          sessionStorage.setItem("skibeen.reopen", store.authed || store.mode === "sb" ? "in" : "out");
        } catch (e) {}
        noSplash();
        location.reload();
      })
  );
}
