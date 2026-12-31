/* === Ustawienia: rozwijane wiersze (Wygląd, Język, Mapa) i szukanie opcji === */
/* rozwija jeden wiersz (.setx), pozostałe zwija */
function setExp(x, on) {
  const b = x.closest(".fbody");
  b.querySelectorAll(".setx").forEach(y => {
    const o = y === x && on;
    y.firstChild.setAttribute("aria-expanded", o);
    y.lastChild.hidden = !o;
  });
}
function setRows(ov) {
  const b = ov.querySelector(".fbody"),
    q = s => b.querySelector(s),
    row = (id, sec, name, val, ...inner) => {
      const x = document.createElement("div");
      x.className = "setx";
      x.id = id;
      if (sec) x.dataset.sec = sec;
      x.innerHTML = `<button type="button" class="setrow" aria-expanded="false"><span class="srt">${tr(name)}</span><small></small><span class="sra"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></span></button><div class="setxb" hidden></div>`;
      x.lastChild.append(...inner.filter(Boolean));
      const show = () => {
        const on = x.lastChild.querySelector(".seg button.on");
        x.querySelector("small").textContent = on ? on.textContent : "";
      };
      x.firstChild.onclick = () => {
        setExp(x, x.lastChild.hidden);
        show();
      };
      x.lastChild.addEventListener("click", () => setTimeout(show));
      setTimeout(show);
      return x;
    },
    list = (...rows) => {
      const d = document.createElement("div");
      d.className = "setlist";
      d.append(...rows.filter(Boolean));
      return d;
    };
  const theme = q("#themeseg"),
    lang = q('[data-sec="lang"]'),
    look = theme && theme.closest(".sbox"),
    ml = q("#mlseg");
  if (look) {
    const more = document.createElement("div");
    more.id = "lkmore";
    more.hidden = true;
    ["#lkprev", "#accsw", ".lkhint"].forEach(s => q(s) && more.append(q(s)));
    const link = document.createElement("button");
    link.type = "button";
    link.className = "plnk";
    link.id = "lkopen";
    link.textContent = tr("Więcej kolorów");
    link.setAttribute("aria-expanded", "false");
    link.onclick = () => {
      more.hidden = !more.hidden;
      link.setAttribute("aria-expanded", !more.hidden);
    };
    const fld = theme.closest(".fld");
    if (lang) lang.removeAttribute("data-sec");
    look.before(list(row("sx-theme", "", "Motyw", "", theme, link), lang && row("sx-lang", "lang", "Język", "", lang.querySelector(".seg"))), more);
    if (lang) lang.remove();
    if (fld) fld.remove();
  }
  if (ml) {
    const box = ml.closest(".sbox");
    box.replaceWith(list(row("sx-map", "", "Mapa", "", ...box.childNodes)));
  }
}
/* co można znaleźć: [element, nazwa, synonimy (tłumaczone)] */
const SETFIND = [
  ["#sx-theme", "Motyw", "ciemny jasny noc tryb wygląd"],
  ["#lkopen", "Więcej kolorów", "kolor akcent barwa"],
  ["#sx-lang", "Język", "english deutsch italiano angielski niemiecki włoski"],
  ["#spseg", "Widok ośrodka (zima)", "skipass karnet"],
  ["#dayopen", "W czasie wyjazdu zaczynaj od planu dnia", "start plan dzień"],
  ["#trksw", "Zapisuj ślady na koncie", "nagrania gps kopia prywatność narty wędrówka"],
  ["#sx-map", "Mapa", "interaktywna klasyczna kontury"],
  ["#auto3d", "3D włącza się samo", "góry mapa 3d automatycznie"],
  ["#litesw", "Lżejsza mapa", "tnie przycina płynność wydajność słaby komputer"],
  ["#uname", "Nazwa użytkownika", "nick konto login hasło"],
  ["#upriv", "Konto prywatne", "prywatność obserwujący"],
  ["#lgopen", "Zaloguj się", "konto hasło"],
  ["#lout", "Wyloguj", "konto hasło"],
  ["#ldel", "Usuń konto", "kasuj skasuj konto hasło"],
  ["#hibtn", "Import danych", "garmin strava gpx apple zdrowie slopes wczytaj"],
  ["#exgpx", "Eksport GPX", "garmin strava kopia pobierz"],
  ["#exkml", "Eksport KML (Google My Maps)", "kopia pobierz google"],
  ["#exjson", "Pobierz moje dane (JSON)", "eksport kopia rodo"],
  ["#lrfsh", "Odśwież dane z konta", "synchronizacja"],
  ["#tourbtn", "Pełny przewodnik", "pomoc samouczek"],
  ["#bugbtn", "Zgłoś błąd lub pomysł", "kontakt napisz"],
  ["#instset", "Aplikacja na telefonie", "instalacja zainstaluj ekran główny"]
];
function setSearch(ov) {
  const b = ov.querySelector(".fbody"),
    w = document.createElement("div");
  w.className = "setq";
  w.innerHTML = `<label>${IC.srch}<input type="search" id="setq" placeholder="${esc(tr("Szukaj w ustawieniach"))}" aria-label="${esc(tr("Szukaj w ustawieniach"))}" autocomplete="off"></label><div class="setqr setlist"></div>`;
  b.prepend(w);
  const inp = w.querySelector("input"),
    res = w.querySelector(".setqr");
  inp.oninput = () => {
    const n = norm(inp.value.trim()),
      L = n ? SETFIND.filter(([s, name, syn]) => b.querySelector(s) && norm(tr(name) + " " + tr(syn)).includes(n)) : [];
    res.innerHTML = L.map(([s, name]) => `<button type="button" class="setrow" data-s="${s}"><span class="srt">${tr(name)}</span></button>`).join("");
    if (n && !L.length) res.innerHTML = `<div class="setrow">${tr("Nic nie znaleziono")}</div>`;
  };
  res.onclick = e => {
    const k = e.target.closest("[data-s]");
    if (!k) return;
    const el = b.querySelector(k.dataset.s),
      x = el.closest(".setx"),
      more = el.closest("#lkmore") || (el.id === "lkopen" && b.querySelector("#lkmore"));
    inp.value = "";
    res.innerHTML = "";
    inp.blur();
    if (x) setExp(x, true);
    if (more) more.hidden = false;
    const hit = x || (el.matches("input,.seg") ? el.closest(".fld") || el : el),
      j = b.querySelector(".setjump");
    b.scrollTo({ top: b.scrollTop + hit.getBoundingClientRect().top - b.getBoundingClientRect().top - (j ? j.offsetHeight : 0) - 12 });
    hit.classList.add("sethl");
    setTimeout(() => hit.classList.remove("sethl"), 1000);
  };
}
