/* === Ustawienia (stopka #PRZED-PUBLIKACJĄ), wycieczka po aplikacji === */
function instSettingsHtml(){
  if (location.protocol.indexOf("http") !== 0) return "";
  const head = `<div class="fld" style="margin-top:12px"><label>APLIKACJA</label>`;
  if (isStandalone()) return head + `<div class="small">Aplikacja jest zainstalowana ✓</div></div>`;
  return head + (instPrompt ? `<button class="btn pri" id="instset" style="width:100%;margin-bottom:6px">${IC.phone} ${instEnv().desk ? "Zainstaluj jako aplikację" : "Dodaj do ekranu głównego"}</button>` : "") + `<div class="small" id="instmsg">${instStepsHtml()}</div></div>`;
}
function settingsCard(){
  return `<div class="card"><h3>Ustawienia</h3><div class="fld"><span style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm" id="tourbtn" type="button">Pokaż przewodnik</button><button class="btn sm" id="bugbtn" type="button">Zgłoś błąd lub pomysł</button><button class="btn sm" id="hibtn" type="button">Import z Apple Health</button></span></div><div class="fld"><label>JĘZYK / LANGUAGE / SPRACHE / LINGUA</label><select class="sel" id="langsel"><option value="pl">Polski</option><option value="en">English</option><option value="de">Deutsch</option><option value="it">Italiano</option></select></div><div class="fld"><label>MOTYW</label><div class="seg big" id="themeseg"><button data-v="auto">Jak w systemie</button><button data-v="light">Jasny</button><button data-v="dark">Ciemny</button></div></div><div class="fld"><label>MAPA</label><div class="seg big" id="mlseg"><button data-v="1">Interaktywna</button><button data-v="0">Klasyczna</button></div><div class="small" style="margin-top:4px">Interaktywna ma kontury lądów, nazwy jezior i cieniowanie gór po przybliżeniu. Jeśli przycina albo się psuje, wróć do klasycznej.</div></div>${instSettingsHtml()}<div style="margin-top:10px"><button class="btn" id="lclose" style="width:100%">Zamknij</button></div><div class="small" style="margin-top:12px;text-align:center"><a href="prawne/#regulamin" target="_blank" rel="noopener">Regulamin</a> · <a href="prawne/#prywatnosc" target="_blank" rel="noopener">Polityka prywatności</a> · <a href="prawne/#zrodla" target="_blank" rel="noopener">Źródła danych</a></div><div class="small" style="opacity:.55;margin-top:6px;text-align:center">Wersja ${APPV}</div></div>`;
}
function ovBox(){
  let ov = $("acctov"); if (!ov) { ov = document.createElement("div"); ov.id = "acctov"; document.body.append(ov); ov.addEventListener("click", e => { if (e.target === ov) closeAccount(); }); }
  clearTimeout(closeAccount._t); ov.classList.remove("full"); const fresh = ov.style.display !== "flex" || ov.classList.contains("out"); ov.classList.remove("out"); ov.style.display = "flex"; ov.style.flexDirection = "column"; ov.style.alignItems = "center"; if (fresh) { ov.classList.remove("in"); void ov.offsetWidth; ov.classList.add("in"); } return ov;
}
const tripsPre = () => { tripOpen = null; tripsTab = "trips"; renderTrips(); };
function tourDemo(){
  const W = MODE === "w", iso = k => { const d = new Date(); d.setDate(d.getDate() + k); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const pool = R.filter(r => r.y != null && (W || (r.hikes || []).some(h => !h.del))).sort((x, y) => y.k - x.k), b0 = pool[0];
  const near = pool.filter(r => r !== b0 && km2(b0, r) < 60).slice(0, 3), far = pool.find(r => km2(b0, r) > 120);
  const mkI = (r, day, v, cm) => { const h = W ? null : (r.hikes || []).find(z => !z.del); return {id: newTripId(), p: r.id, n: W ? r.n : h.n, m: W ? "w" : undefined, day, by: "test2", v, cm: cm || []}; };
  const items = [];
  if (b0) items.push(mkI(b0, 1, {test1: 1, test2: 1, test3: 1}, [{u: "test3", t: W ? "Tu jest najlepszy śnieg!" : "Ten szlak koniecznie!"}]));
  if (near[0]) items.push(mkI(near[0], 1, {test1: 1, test3: -1}));
  if (near[1]) items.push(mkI(near[1], 2, {test2: 1}));
  if (far) items.push(mkI(far, 3, {}));
  if (near[2]) items.push(mkI(near[2], 0, {test1: 1, test2: 1}));
  const cs = [
    {id: newTripId(), w: "Nocleg", a: 1260, cu: "PLN", by: "test1", at: Date.now()},
    {id: newTripId(), w: W ? "Skipassy" : "Bilety i parking", a: 96, cu: "EUR", fr: 4.3, by: "test2", sp: ["test1", "test2"], at: Date.now()},
    {id: newTripId(), w: W ? "Obiad na stoku" : "Obiad w schronisku", a: 78, cu: "CHF", fr: 4.6, by: "test3", at: Date.now()}
  ];
  return {id: "tour-demo", name: "Przykładowy wyjazd", from: iso(3), to: iso(5), note: "Nocleg w pensjonacie, dojazd dwoma autami.", items, dn: {1: "Wyjście o 7:00, śniadanie wcześniej."}, costs: cs, pack: [{id: newTripId(), n: "Rezerwacja noclegu", ok: true, who: "test1"}, {id: newTripId(), n: "Ubezpieczenie", ok: false, who: "test3"}], shop: [{id: newTripId(), n: "Makaron", ok: true}, {id: newTripId(), n: "Woda i batony", ok: false}], settle: [], cc: [], cur: "zł", rt: {EUR: 4.3, CHF: 4.6, USD: 4}, rs: {EUR: "m", CHF: "m", USD: "m"}, rd: Date.now(), mode: MODE, shared: true, owner_name: "test1", members: ["test2", "test3"], rsvp: {test1: "y", test2: "y", test3: "m"}, demo: true};
}
const TOUR = [
  {t: "Witaj", x: "Pokażę to, czego nie widać na pierwszy rzut oka, przede wszystkim planer wyjazdów. Możesz pominąć w każdej chwili."},
  {v: "mapa", s: "#mode", t: "Zima i lato", x: "Ten przełącznik zmienia tryb: <b>Skied there</b> to ośrodki narciarskie zimą, <b>Hiked there</b> to miejsca i szlaki górskie latem. Każdy tryb ma własną mapę, listę, statystyki i oceny."},
  {v: "mapa", s: ".legend", t: "Legenda to przełącznik", x: "Zielony to miejsca, w których byłeś, żółty to planowane, niebieski to jeszcze nie. <b>Kliknij kolor w legendzie, żeby ukryć albo pokazać punkty tego rodzaju</b>, na przykład tylko Twoje plany albo same nieodwiedzone."},
  {v: "mapa", pre: () => { TOURSA = showAll; showAll = true; mapRefresh(); }, el: () => { const m = $("map").getBoundingClientRect(), cx = innerWidth / 2, cy = (m.top + m.bottom) / 2; let best = null, bd = 1e9; dots.forEach(d => { const q = d.c.getBoundingClientRect(); if (q.width < 1) return; const x = q.left + q.width / 2, y = q.top + q.height / 2; if (x < 40 || x > innerWidth - 40 || y < m.top + 110 || y > m.bottom - 90) return; const dd = Math.hypot(x - cx, y - cy); if (dd < bd) { bd = dd; best = d.c; } }); return best; }, pad: 12, t: "Karta miejsca", x: "Kropka na mapie to miejsce. Dotknij jej, a otworzy się karta: oznaczysz wizytę, odhaczysz pojedyncze szlaki, ocenisz miejsce i przeczytasz opinie innych. Wszystkie opinie są publiczne, więc Twoja pomaga następnym."},
  {v: "mapa", pre: () => openMapFilters(), s: "#mfv", t: "Trzy tryby mapy", x: "To pole Tryb w filtrach mapy.<br>• <b>Zwykły</b>: Twoje miejsca, wizyty i plany.<br>• <b>Znajomi</b>: mapa ze znajomymi, gdzie byli i co planują.<br>• Trzeci tryb zostawiam Tobie do odkrycia."},
  {v: "mapa", pre: () => openMapFilters(), s: ".mfg2", t: "Pozostałe filtry", x: "Kraj, ocena, wielkość i wysokość (zima) albo grupa (lato), a także pogoda: opady, chmury i dzień prognozy. Aktywne filtry pokazują się potem jako małe żetony na mapie. Wyczyść resetuje je i wraca do trybu zwykłego."},
  {v: "mapa", s: "#frbtn", t: "Znajomi", x: "Dodaj znajomych po nicku. Dzięki temu działa tryb znajomi, a w wyjazdach możesz planować razem z nimi."},
  {v: "wyjazdy", s: '#nav button[data-t="wyjazdy"]', t: "Wyjazdy", x: "Planer wyjazdów. Nowy wyjazd zaczynasz przyciskiem na dole listy: nazwa, daty i cele (zimą także ośrodek bazowy). Z listy miejsc robisz konkretny plan z dniami, kosztami i wspólnymi ustaleniami. Pokażę go na przykładowym wyjeździe."},
  {v: "wyjazdy", s: "#tseg", t: "Pakowanie", x: "Druga zakładka to osobne listy rzeczy do zabrania, z gotowymi podpowiedziami. Odhaczasz spakowane rzeczy bez planowania wyjazdu, a listę możesz zduplikować na kolejny raz."},
  {v: "wyjazdy", demo: 1, s: "#tname", t: "Przykładowy wyjazd", x: "Otwieram demo z trzema osobami: test1, test2 i test3. To tylko pokaz, nic z niego nie zapisuje się na Twoim koncie."},
  {v: "wyjazdy", demo: 1, s: ".tday.t1 .tit", t: "Cele w dniach", x: "Cele przypisane do dnia pokazują pod nazwą prognozę pogody na ten dzień (po ustawieniu dat wyjazdu). Nazwa otwiera wyszukiwanie w Google, a znacznik po lewej oznacza, że cel jest zrobiony."},
  {v: "wyjazdy", demo: 1, s: ".thandle", t: "Układanie dni", x: "Chwyć uchwyt i przeciągnij cel na inny dzień albo w inne miejsce w dniu. Cele bez dnia czekają w sekcji Do rozplanowania. Jeśli dzień jest zbyt długi albo miejsca są daleko od siebie, pojawi się ostrzeżenie."},
  {v: "wyjazdy", demo: 1, s: ".tvg", t: "Głosy i komentarze", x: "Gdy wyjazd jest wspólny, każdy może dać plus albo minus celowi i go skomentować. Cele bez dnia ustawiają się według wyniku głosowania, więc najlepsze są na górze."},
  {v: "wyjazdy", demo: 1, s: "#rsvseg", t: "Kto jedzie", x: "Każdy uczestnik odpowiada Jadę, Może albo Nie jadę. Pod spodem widać podsumowanie, ile osób jedzie i kto jeszcze nie odpowiedział."},
  {v: "wyjazdy", demo: 1, s: ".tact", t: "Kalendarz, mapa, znajomi", x: "Kalendarz dodaje dni z przypisanymi celami do kalendarza na Twoim urządzeniu. Mapa pokazuje trasę wyjazdu dzień po dniu. Przycisk współdzielenia zaprasza znajomych po nicku, a oni widzą i edytują ten sam plan."},
  {v: "wyjazdy", demo: 1, el: () => { const rows = []; (TOURDEMO ? TOURDEMO.costs : []).forEach(c => { const card = [...document.querySelectorAll(".tcd .card")].find(x => x.textContent.includes(c.w) && !x.style.cssText.includes("--acc")); if (card) rows.push(card.closest(".swr") || card); }); if (!rows.length) return null; return {getBoundingClientRect: () => { const q = rows.map(x => x.getBoundingClientRect()), l = Math.min(...q.map(x => x.left)), tp = Math.min(...q.map(x => x.top)), rt = Math.max(...q.map(x => x.right)), bt = Math.max(...q.map(x => x.bottom)); return {left: l, top: tp, right: rt, bottom: bt, width: rt - l, height: bt - tp}; }, scrollRef: rows[0]}; }, t: "Wydatki", x: "Tu trzy wydatki, każdy w innej walucie: złotych, euro i frankach. Każdy ma osobę, która zapłaciła, i osoby, na które się dzieli. Obcą walutę aplikacja przelicza na walutę rozliczenia, a kurs widać pod kwotą. Nowy wydatek dodajesz plusem przy nagłówku Koszty."},
  {v: "wyjazdy", demo: 1, s: ".tfx > summary", t: "Waluty i kursy", x: "Rozliczasz w jednej walucie, a wydatki mogą być w różnych: euro, funty, dolary, franki, korony i inne. Kursy większości walut ustawiają się same, a własną walutę dodasz ręcznie."},
  {v: "wyjazdy", demo: 1, s: ".swr", t: "Własne wydatki", x: "Wydatki, które sam dodałeś, możesz edytować (kwota, data, kurs, podział) albo usunąć ikonami obok kwoty. Cudzych wydatków nie zmienisz."},
  {v: "wyjazdy", demo: 1, s: ".tcd > .card", t: "Rozliczenie", x: "Aplikacja sama liczy, kto komu ile oddaje, po przeliczeniu wszystkich walut. Gdy ktoś odda pieniądze, klika Rozliczone i dług znika z listy."},
  {v: "wyjazdy", demo: 1, s: ".tsd > summary", t: "Lista zakupów", x: "Wspólna lista do kupienia. Po odhaczeniu możesz wpisać, ile to kosztowało, a kwota trafi do kosztów i rozliczenia."},
  {v: "wyjazdy", demo: 1, s: ".tpd > summary", t: "Do ogarnięcia", x: "Sprawy przed wyjazdem, za które odpowiada konkretna osoba, na przykład rezerwacja albo ubezpieczenie. Własne rzeczy do zabrania odhaczasz w zakładce Pakowanie."},
  {v: "wyjazdy", demo: 1, s: "#tact", t: "Obecny wyjazd", x: "W trakcie terminu wyjazd włącza się sam jako obecny, a tym przyciskiem ustawisz to ręcznie. Dzięki temu skróty do dodawania działają od razu na nim."},
  {v: "wyjazdy", demo: 1, s: "#tfin", t: "Zakończ wyjazd", x: "Po powrocie kliknij to, a miejsca z wyjazdu zapiszą się na mapie jako odwiedzone. Nie musisz zaznaczać ich po kolei."},
  {v: "wyjazdy", demo: 1, s: "#fabx", t: "Szybkie akcje", x: "Okrągły przycisk w rogu, gdy masz wyjazd. Dodaje wydatek, rzecz do sklepu, rzecz do zabrania albo znajomego bez wchodzenia w szczegóły wyjazdu."},
  {v: "statystyki", s: '#nav button[data-t="statystyki"]', t: "Staty", x: "Podsumowanie Twoich miejsc, krajów i szlaków oraz rankingi tego, co zaznaczyłeś."},
  {v: "statystyki", cond: () => SBC && store && store.sb && !RO, s: "#rkscope", t: "Ranking społeczności", x: () => "Przełącznik na Społeczność pokazuje rankingi wszystkich użytkowników: gdzie ludzie najczęściej byli, gdzie chcą jechać i co jest najwyżej oceniane." + (MODE === "s" ? " Latem jest tam nawet ranking szarlotek ze schronisk." : "")},
  {v: "wyjscia", cond: () => !RO && typeof outOn === "function" && outOn(), pre: () => { try { renderOutings(); } catch(e){} }, s: "#outnew", t: "Wyjścia: szukasz ludzi na jeden szlak?", x: () => MODE === "s" ? "Wyjście to jednodniowa wyprawa na <b>konkretny szlak</b>. Wybierasz szlak i dzień, a chętni dołączają od razu albo po Twojej akceptacji. Jest czat i punkt zbiórki widoczny tylko dla przyjętych. Wyjście znika dzień po terminie." : "Wyjście to jednodniowy wypad w wybrane miejsce. Wybierasz miejsce i dzień, a chętni dołączają od razu albo po Twojej akceptacji. Jest czat i punkt zbiórki widoczny tylko dla przyjętych. Wyjście znika dzień po terminie."},
  {v: "wyjscia", cond: () => !RO && typeof outOn === "function" && outOn(), pre: () => { try { renderOutings(); } catch(e){} }, s: "#outs .sech", t: "Znajdź wyjście", x: "Poniżej są wyjścia innych osób. Możesz dołączyć albo poprosić o dołączenie i dopisać wiadomość do organizatora. „Pokaż na mapie” zostawia na niej tylko miejsca z otwartymi wyjściami. Wyjście możesz też utworzyć z dnia wspólnego wyjazdu."},
  {only: "w", pre: () => openSettings(), s: "#hibtn", t: "Import z Apple Health", x: "W Ustawieniach możesz wczytać swoje dni narciarskie z eksportu Apple Health (<b>export.zip</b> lub export.xml, np. z aplikacji Ski Tracks). Plik jest czytany tylko w Twojej przeglądarce. Aplikacja rozpoznaje ośrodki po nazwie z komentarza treningu albo po trasie GPS, skleja kolejne dni w jedną wizytę i liczy dni, kilometry i prędkość maksymalną. Przed zapisem widzisz podgląd, a potem możesz każdą wizytę poprawić."},
  {t: "Gotowe", x: "Dodaj pierwsze miejsce, w którym byłeś. Przewodnik wrócisz w Ustawieniach."}
];
function startTour(force){
  const STEPS = TOUR.filter(q => (!q.only || q.only === MODE) && (!q.cond || q.cond()));
  try { if (!force && (localStorage.getItem("skibeen.tour") === "1" || RO || Object.keys(wVisits).length + Object.keys(sVisits).length)) return; } catch(e){}
  if ($("tour")) return;
  let i = 0; const ov = document.createElement("div"); ov.id = "tour";
  ov.style.cssText = "position:fixed;inset:0;z-index:9998";
  const end = () => { try { localStorage.setItem("skibeen.tour", "1"); } catch(e){} ov.remove(); if (TOURSA !== null) { showAll = TOURSA; TOURSA = null; try { mapRefresh(); } catch(e){} } TOURDEMO = null; TOURME = ""; tripOpen = null; try { closeAccount(); show("mapa"); updateFab(); } catch(e){} try { instAfterOnboarding(); } catch(e){} };
  const draw = () => {
    const t = STEPS[i], last = i === STEPS.length - 1, W = innerWidth, H = innerHeight;
    try { closeAccount(); } catch(e){}
    if (TOURSA !== null) { showAll = TOURSA; TOURSA = null; try { mapRefresh(); } catch(e){} }
    TOURDEMO = t.demo ? (TOURDEMO || tourDemo()) : null; TOURME = t.demo ? "test1" : "";
    if (t.v) { try { show(t.v); } catch(e){} }
    if (t.v === "wyjazdy") { try { if (t.demo) { tripOpen = "tour-demo"; tripsTab = "trips"; renderTrips(); } else tripsPre(); } catch(e){} }
    else if (!t.v) { tripOpen = null; }
    if (t.pre) { try { t.pre(); } catch(e){} }
    ov.innerHTML = '<div style="position:fixed;inset:0;background:rgba(5,10,20,.78)"></div>';
    const place = first => {
      if (!$("tour") || STEPS[i] !== t) return;
      let el = t.el ? t.el() : t.s ? document.querySelector(t.s) : null; for (let u = 0; el && u < 4 && el.getBoundingClientRect().width < 4; u++) el = el.parentElement;
      if (el && t.demo && first) { const sc = $("v-wyjazdy"), rr0 = el.getBoundingClientRect(); sc.scrollTop += rr0.top - H * 0.25; }
      let r = el ? el.getBoundingClientRect() : null;
      if (r && (r.width < 4 || r.height < 4)) r = null;
      const cw = Math.min(330, W - 24), cx = r ? r.left + r.width / 2 : W / 2;
      const cl = Math.max(12, Math.min(W - cw - 12, cx - cw / 2));
      const pad = t.pad || 6, below = r ? (r.top + r.height / 2) < H / 2 : true;
      const hole = r ? `<div style="position:fixed;left:${r.left - pad}px;top:${r.top - pad}px;width:${r.width + pad * 2}px;height:${r.height + pad * 2}px;border-radius:12px;box-shadow:0 0 0 100vmax rgba(5,10,20,.78);outline:2px solid var(--accent);pointer-events:none"></div>` : `<div style="position:fixed;inset:0;background:rgba(5,10,20,.78)"></div>`;
      const pos = !r ? `top:50%;transform:translateY(-50%)` : below ? `top:${r.bottom + pad + 16}px` : `bottom:${H - r.top + pad + 16}px`;
      const ax = r ? Math.max(18, Math.min(cw - 30, cx - cl - 6)) : 0;
      const arrow = r ? `<div style="position:absolute;${below ? "top:-7px" : "bottom:-7px"};left:${ax}px;width:14px;height:14px;background:var(--bg2);transform:rotate(45deg);border:1px solid var(--line);border-${below ? "right" : "left"}:0;border-${below ? "bottom" : "top"}:0"></div>` : "";
      ov.innerHTML = hole + `<div class="card" style="position:fixed;left:${cl}px;width:${cw}px;${pos};text-align:left;padding:16px;margin:0;background:var(--bg2);backdrop-filter:none"><div class="small" style="margin-bottom:4px">${i + 1} / ${STEPS.length}</div><h3 style="margin:0 0 6px">${t.t}</h3><p style="color:var(--mute);margin:0 0 14px;line-height:1.45;font-size:14px">${typeof t.x === "function" ? t.x() : t.x}</p><div style="display:flex;gap:8px"><button class="btn" id="tskip" style="flex:1">${last ? "Zamknij" : "Pomiń"}</button><button class="btn pri" id="tnext" style="flex:2">${last ? (t.btn || "Zaczynamy") : "Dalej"}</button></div>${arrow}</div>`;
      $("tskip").onclick = end; $("tnext").onclick = () => { if (last) end(); else { i++; draw(); } };
    };
    setTimeout(() => place(true), t.v ? 420 : 0); setTimeout(() => place(false), (t.v ? 420 : 0) + 500);
  };
  document.body.append(ov); draw();
}
function openSettings(){ SOC.ov = ""; ovBox().innerHTML = settingsCard(); bindSettings(); const cl = $("lclose"); if (cl) cl.onclick = closeAccount; }
function bindSettings(){
  { const sg = $("themeseg"); if (sg) { const cur = () => { let v = "auto"; try { v = localStorage.getItem("skibeen.theme") || "auto"; } catch(e){} return v; }, mark = () => sg.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.v === cur())); mark(); sg.onclick = e => { const b = e.target.closest("button"); if (!b) return; try { localStorage.setItem("skibeen.theme", b.dataset.v); } catch(e){} applyTheme(); mark(); }; } }
  { const tb = $("tourbtn"); if (tb) tb.onclick = () => { closeAccount(); startTour(true); }; }
  { const bb = $("bugbtn"); if (bb) bb.onclick = openBugReport; }
  { const hb = $("hibtn"); if (hb) hb.onclick = openHealthImport; }
  { const sg = $("mlseg"); if (sg) { const mark = () => sg.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.v === (mlOn ? "1" : "0"))); mark(); sg.onclick = e => { const b = e.target.closest("button"); if (!b) return; mlSet(b.dataset.v === "1"); mark(); }; } }
  const ib = $("instset"); if (ib) ib.onclick = async () => { await doInstall(); const m = $("instmsg"); if (!instPrompt && ib) ib.style.display = "none"; };
  const ls = $("langsel"); if (ls) { ls.value = LANG; ls.onchange = () => { try { localStorage.setItem("skibeen.lang", ls.value); } catch(e){} location.reload(); }; }
}
