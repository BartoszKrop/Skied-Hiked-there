/* === konto, znajomi (overlay), podsumowania/statystyki, zgłoszenie błędu, analityka === */
/* ekran „Znajomi” (przycisk #frbtn w nagłówku); top === true: od góry (zmiana zakładki), inaczej zachowaj przewinięcie */
function renderFriends(top) {
  const v = $("v-znajomi"),
    st = v.scrollTop;
  $("friends").innerHTML = friendsCard();
  bindFriends();
  v.scrollTop = top === true ? 0 : st;
}
/* osobny wpis w historii: „wstecz” i drugie stuknięcie w przycisk wracają na poprzedni ekran (hashchange w 15) */
function openFriends() {
  const from = show._t;
  leaveAccount();
  if (from !== "znajomi") {
    openFriends.from = from;
    try {
      if (!RO) history.pushState({ fr: 1 }, "", "#znajomi");
    } catch (e) {}
  }
  show("znajomi");
  $("v-znajomi").scrollTop = 0;
}
/* „Profil i ustawienia”: pełny ekran ze stałym nagłówkiem (wyjście zawsze widoczne), przewija się tylko treść; systemowe „wstecz” zamyka */
/* ustawienia: jedna przewijana strona z sekcjami (`.setsec[data-sec]`) i przyklejonym rzędem skrótów. Treść to te same pola i id co dawniej,
   tylko poprzenoszone, więc obsługa z bindAccount/bindSettings zostaje. SETN = nazwy dla wyszukiwarki, SETH = nagłówki sekcji */
const SETN = { look: "Wygląd", lang: "Język", map: "Mapa", acc: "Konto i prywatność", data: "Import i eksport", help: "Pomoc", adm: "Admin" };
const SETH = { look: "Wygląd", map: "Mapa", acc: "Konto", data: "Dane", help: "Pomoc", adm: "Admin" };
function setPages(ov) {
  const b = ov.querySelector(".fbody"),
    q = s => b.querySelector(s),
    on = !!(store.mode === "sb" || store.authed) && !!q("#lout"),
    p = store.prof || {},
    nick = p.username || store.name || "",
    el = (tag, cls, html) => {
      const e = document.createElement(tag);
      e.className = cls;
      if (html) e.innerHTML = html;
      return e;
    },
    box = s => {
      const e = q(s);
      return e && e.closest(".sbox");
    },
    mk = ids => {
      const d = el("div", "setlist");
      ids.forEach(i => q("#" + i) && d.append(q("#" + i)));
      return d.children.length ? d : null;
    },
    sec = (k, ...parts) => {
      const x = parts.filter(Boolean);
      if (!x.length) return null;
      const e = el("section", "setsec");
      e.dataset.sec = k;
      e.append(el("h4", "seth", tr(SETH[k])), ...x);
      return e;
    };
  const lang = el(
    "div",
    "fld",
    `<label>${tr("Język")}</label><div class="seg big slang2">${[
      ["pl", "Polski"],
      ["en", "English"],
      ["de", "Deutsch"],
      ["it", "Italiano"]
    ]
      .map(([l, n]) => `<button type="button" data-l="${l}" class="${l === LANG ? "on" : ""}" aria-pressed="${l === LANG}">${n}</button>`)
      .join("")}</div>`
  );
  lang.dataset.sec = "lang";
  const look = box("#accsw");
  if (look) look.append(lang);
  const inst = q("#instmsg") && q("#instmsg").closest(".sbox"),
    data = mk(["hibtn", "exkml", "exgpx", "exjson"]),
    help = mk(["tourbtn", "bugbtn"]),
    exmsg = q("#exmsg"),
    ldel = q("#ldel"),
    lg = q("#lgopen"),
    out = q("#lout");
  if (help)
    help.insertAdjacentHTML(
      "beforeend",
      `<a class="setrow" href="prawne/#regulamin" target="_blank" rel="noopener"><span class="sri">${IC.note}</span><span class="srt">${tr("Regulamin i prywatność")}</span><span class="sra">${IC.ne}</span></a>`
    );
  const secs = [
    sec("look", look),
    sec("map", box("#mlseg")),
    sec("acc", q("#accbox .sbox")),
    sec("data", data, mk(["lrfsh"]), exmsg),
    sec("help", help, inst && el("div", "seth2", tr("Aplikacja na telefonie")), inst),
    on && store.admin ? sec("adm", mk(["ladm", "lpins", "lai"])) : null
  ].filter(Boolean);
  const jump = el("nav", "setjump", secs.map(e => `<button type="button" data-go="${e.dataset.sec}">${tr(SETH[e.dataset.sec])}</button>`).join(""));
  jump.onclick = e => {
    const r = e.target.closest("[data-go]");
    if (r) setGo(r.dataset.go, true);
  };
  const L = el("div", "setpage");
  if (lg) L.append(lg);
  else if (on) {
    const me = el(
      "button",
      "setme",
      `<span class="pav">${esc(String(nick || "?").charAt(0))}</span><span class="srt"><b>${esc(p.username ? "@" + nick : nick)}</b><small>${tr("Mój profil")}</small></span><span class="sra">›</span>`
    );
    me.type = "button";
    me.onclick = () => openPerson(nick);
    L.append(me);
  }
  L.append(...secs);
  if (out) {
    out.className = "setout2";
    L.append(out);
  }
  L.append(el("div", "small setver", `<a href="prawne/#zrodla" target="_blank" rel="noopener">${tr("Źródła danych")}</a> · ${tr("Wersja")} ${APPV}`));
  if (ldel) {
    const d = el("div", "setdelrow");
    d.append(ldel); /* usuwanie konta na samym dole, za linią */
    L.append(d);
  }
  b.replaceChildren(jump, L);
  setRows(ov);
  setSearch(ov);
}
/* przewija stronę ustawień do sekcji (skrót u góry, wyszukiwarka, przewodnik, zaproszenie) */
function setGo(k, smooth) {
  const b = document.querySelector("#acctov .setf .fbody"),
    s = b && b.querySelector(`[data-sec="${k}"]`);
  if (!s) return;
  const x = s.matches(".setx") ? s : s.querySelector(".setx:only-child, :scope>.setlist>.setx#sx-map");
  if (x) setExp(x, true);
  const j = b.querySelector(".setjump");
  b.scrollTo({
    top: b.scrollTop + s.getBoundingClientRect().top - b.getBoundingClientRect().top - (j ? j.offsetHeight : 0) - 4,
    behavior: smooth ? "smooth" : "auto"
  });
}
/* „Zaloguj się”: pełny ekran logowania (loginCard) */
function openLogin() {
  if (store.authed) return openAccount();
  const ov = ovBox();
  SOC.ov = "login";
  ov.innerHTML = loginCard();
  ov.classList.add("full");
  bindAccount();
  ov.querySelector(".lgx").onclick = closeAccount;
  lwSync();
}
function openAccount() {
  const was = SOC.ov === "account" ? document.querySelector("#acctov .setf .fbody") : null,
    bk = was ? setSnap(was) : SETBK,
    st = bk ? bk.top : 0;
  const ov = ovBox();
  SETBK = null;
  SOC.ov = "account";
  ov.innerHTML = `<div class="card fcard setf ok-str"><div class="fhd"><button type="button" class="fback ovx" aria-label="Zamknij"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><h3>${tr("Ustawienia")}</h3></div><div class="fbody">${accountCard()}${settingsCard()}</div></div>`;
  ov.classList.add("full");
  setPages(ov);
  bindAccount();
  bindSettings();
  ov.querySelector(".fhd .fback").onclick = closeAccount;
  if (st) ov.querySelector(".fbody").scrollTop = st;
  lwSync();
}
/* wyjście z ustawień i okien nad nimi od razu do aplikacji (dolne menu, przewodnik, przejście do miejsca, wylogowanie) */
function leaveAccount() {
  AI.rb = null;
  if (SETBK) {
    SETBK = null;
    SOC.ov = "account";
  }
  closeAccount();
}
function closeAccount() {
  const sub = $("acctov") && $("acctov").style.display === "flex" && document.querySelector("#acctov>.card");
  if (sub && sub._back) return sub._back(); // pod-strona okna (wybór okładki): piętro wyżej
  if (AI.rb && aiBack()) return; // trasa albo formularz otwarte z czatu: z powrotem do czatu
  if (SETBK) return openAccount(); // zamknięte okno otwarte z ustawień: z powrotem do ustawień
  lwSync();
  SOC.ov = "";
  const ov = $("acctov");
  if (!ov || ov.style.display === "none") return;
  clearTimeout(closeAccount._t);
  ov.classList.remove("in");
  if (ov.classList.contains("full") || (window.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches)) {
    ov.classList.remove("out");
    ov.style.display = "none";
    return;
  }
  ov.classList.add("out");
  closeAccount._t = setTimeout(() => {
    ov.classList.remove("out");
    ov.style.display = "none";
  }, 220);
}
/* usuwanie konta: wpisanie własnego nicka małymi literami odblokowuje przycisk, który wywołuje RPC delete_my_account (social10.sql) */
function openDelAcct() {
  const nick = String((store.prof && store.prof.username) || "").toLowerCase(),
    ov = nick && ovBox();
  if (!nick) {
    toast("Najpierw ustaw nazwę użytkownika.");
    return;
  }
  ov.innerHTML = `<div class="card"><h3>${esc(tr("Usuń konto"))}</h3><div class="sub">${esc(tr("Konto i wszystkie Twoje dane (mapa, oceny, notatki, wyjazdy, wyjścia, obserwowanie) zostaną usunięte na stałe. Tego nie da się cofnąć."))}</div>
    <div class="fld" style="margin-top:12px"><label>${esc(tr("Aby potwierdzić, wpisz swój nick małymi literami:"))} <b>${esc(nick)}</b></label><input id="dnick" class="lin" autocapitalize="none" autocomplete="off" spellcheck="false" placeholder="${esc(nick)}"></div>
    <button class="btn bad" id="dgo" disabled style="width:100%;margin-top:10px">${esc(tr("Usuń konto na zawsze"))}</button><button class="btn" id="dno" style="width:100%;margin-top:8px">${esc(tr("Anuluj"))}</button><div class="small" id="dmsg" style="min-height:16px;margin-top:8px"></div></div>`;
  const inp = $("dnick"),
    go = $("dgo"),
    msg = $("dmsg");
  inp.oninput = () => {
    go.disabled = inp.value.trim() !== nick;
  };
  $("dno").onclick = openAccount;
  go.onclick = async () => {
    if (inp.value.trim() !== nick) return;
    go.disabled = true;
    inp.disabled = true;
    msg.textContent = tr("Usuwam…");
    try {
      const r = await store.sb.rpc("delete_my_account");
      if (r.error) throw r.error;
    } catch (e) {
      msg.textContent =
        tr("Nie udało się usunąć konta:") +
        " " +
        String((e && e.message) || e).slice(0, 90) +
        (/function|schema cache/i.test(String((e && e.message) || e)) ? " (wymaga social10.sql w Supabase)" : "");
      inp.disabled = false;
      go.disabled = inp.value.trim() !== nick;
      return;
    }
    dirty = false;
    acctDrop();
    try {
      await store.sb.auth.signOut();
    } catch (e) {}
    leaveAccount();
    toast(tr("Konto zostało usunięte"));
  };
}
function bindAccount() {
  oauthUI();
  const us = $("usave");
  if (us)
    us.onclick = async () => {
      const u = ($("uname").value || "").trim().toLowerCase(),
        m = $("umsg");
      if (!/^[a-z0-9_-]{3,20}$/.test(u)) {
        m.textContent = "Nazwa: 3–20 znaków, małe litery, cyfry, _ lub -.";
        return;
      }
      if (await saveProf({ username: u }, m)) {
        openAccount();
      }
    };
  const up = $("upriv");
  if (up)
    up.onclick = async () => {
      const pub = up.getAttribute("aria-checked") === "true";
      up.disabled = true;
      if (await saveProf({ is_public: pub }, $("umsg"))) {
        up.setAttribute("aria-checked", String(!pub));
        $("uprivd").textContent = tr(
          pub
            ? "Każdy może Cię obserwować i zobaczyć Twoją mapę."
            : "Obserwować Cię można tylko po Twojej akceptacji, a mapę widzą tylko zaakceptowani obserwujący."
        );
      }
      up.disabled = false;
    };
  const uc = $("ucopy");
  if (uc) uc.onclick = () => shareLink("Moja mapa", "Zobacz moją mapę:", location.origin + location.pathname + "#u/" + store.prof.username + "/" + MODE);
  const ad = $("ladm");
  if (ad) ad.onclick = openAdmin;
  const pn = $("lpins");
  if (pn) pn.onclick = openPins;
  const ai = $("lai");
  if (ai) ai.onclick = () => openAi();
  const ld = $("ldel");
  if (ld) ld.onclick = openDelAcct;
  const rf = $("lrfsh");
  if (rf)
    rf.onclick = async () => {
      rf.disabled = true;
      rf.textContent = "Odświeżam…";
      await refreshSb();
      if (SOC.ov === "account") openAccount();
      toast("Dane odświeżone");
    };
  const o = $("lout");
  if (o)
    o.onclick = async () => {
      clearTimeout(saveTimer);
      await flush();
      await store.sb.auth.signOut();
      closeAccount();
    };
  const pw = async up => {
    const em = ($("lemail").value || "").trim(),
      pa = $("lpass").value || "";
    const byNick = !up && em.indexOf("@") < 0 && /^@?[A-Za-z0-9_-]{3,20}$/.test(em);
    if (!byNick && !/^\S+@\S+\.\S+$/.test(em)) {
      $("lmsg").textContent = up ? "Podaj poprawny adres e-mail." : "Podaj e-mail lub nick.";
      return;
    }
    if (pa.length < 6) {
      $("lmsg").textContent = "Hasło: minimum 6 znaków.";
      return;
    }
    let nick = "";
    if (up) {
      nick = ($("lnick").value || "").trim().toLowerCase().replace(/^@/, "");
      if (!/^[a-z0-9_-]{3,20}$/.test(nick)) {
        $("lmsg").textContent = "Nick: 3–20 znaków, małe litery, cyfry, _ lub -.";
        $("lnick").focus();
        return;
      }
      try {
        const fr = await store.sb.rpc("nick_free", { q: nick });
        if (fr && !fr.error && fr.data === false) {
          $("lmsg").textContent = "Ten nick jest już zajęty.";
          $("lnick").focus();
          return;
        }
      } catch (e) {}
    }
    $("lmsg").textContent = "Chwilę…";
    let r;
    if (byNick) {
      try {
        const fr = await fetch(SBC.url + "/functions/v1/login-nick", {
          method: "POST",
          headers: { "Content-Type": "application/json", apikey: SBC.key },
          body: JSON.stringify({ nick: em.replace(/^@/, "").toLowerCase(), password: pa })
        });
        const j = await fr.json().catch(() => ({}));
        if (!fr.ok || !j.access_token)
          r = {
            error: {
              message:
                j.error_code === "email_not_confirmed"
                  ? "Najpierw potwierdź adres e-mail."
                  : fr.status >= 500 || fr.status === 404
                    ? "Logowanie nickiem jest chwilowo niedostępne. Użyj e-maila."
                    : "Invalid login credentials" + (j.debug ? " [" + j.debug + "]" : "")
            }
          };
        else r = await store.sb.auth.setSession({ access_token: j.access_token, refresh_token: j.refresh_token });
      } catch (e) {
        r = { error: { message: "Nie udało się połączyć. Spróbuj ponownie." } };
      }
    } else
      r = up
        ? await store.sb.auth.signUp({ email: em, password: pa, options: { data: { nick } } })
        : await store.sb.auth.signInWithPassword({ email: em, password: pa });
    if (r.error) {
      $("lmsg").textContent = /invalid login/i.test(r.error.message)
        ? "Zły e-mail/nick lub hasło (albo konto jeszcze nie istnieje)." +
          ((r.error.message.match(/\[.*\]/) || [""])[0] ? " " + r.error.message.match(/\[.*\]/)[0] : "")
        : r.error.message;
      return;
    }
    if (up && !r.data.session) {
      $("lmsg").textContent = "Konto utworzone, ale Supabase wymaga potwierdzenia e-mailem. Wyłącz „Confirm email”.";
      return;
    }
    const u = r.data && (r.data.user || (r.data.session && r.data.session.user));
    if (u && store.uid !== u.id) attachUser(u);
    closeAccount();
  };
  if ($("lgopen")) $("lgopen").onclick = openLogin;
  const pi = $("lin"),
    pu = $("lup");
  if (pi) pi.onclick = () => pw(false);
  if (pu) pu.onclick = () => pw(true);
  const sw = $("lsw");
  if (sw) {
    let up = false;
    sw.onclick = () => {
      up = !up;
      $("lnick").style.display = up ? "" : "none";
      $("lup").style.display = up ? "" : "none";
      $("ltos").style.display = up ? "" : "none";
      $("lin").style.display = up ? "none" : "";
      $("lsend").style.display = up ? "none" : "";
      $("lgh").textContent = tr(up ? "Załóż konto" : "Zaloguj się");
      sw.textContent = tr(up ? "Masz już konto? Zaloguj się" : "Nie masz konta? Załóż konto");
      $("lpass").autocomplete = up ? "new-password" : "current-password";
      $("lemail").placeholder = tr(up ? "e-mail" : "e-mail lub nick");
      $("lemail").autocomplete = up ? "email" : "username";
      $("lmsg").textContent = "";
      (up ? $("lnick") : $("lemail")).focus();
    };
  }
  const b = $("lsend");
  if (b)
    b.onclick = async () => {
      const em = ($("lemail").value || "").trim();
      if (!/^\S+@\S+\.\S+$/.test(em)) {
        $("lmsg").textContent = "Podaj poprawny adres e-mail.";
        return;
      }
      b.disabled = true;
      $("lmsg").textContent = "Wysyłam…";
      const r = await store.sb.auth.resetPasswordForEmail(em, { redirectTo: location.origin + location.pathname });
      b.disabled = false;
      $("lmsg").textContent = r.error
        ? "Nie udało się wysłać: " + r.error.message
        : "Jeśli konto z tym e-mailem istnieje, wysłaliśmy link do ustawienia nowego hasła (sprawdź też spam).";
    };
}
function openRecovery() {
  ovBox().innerHTML = `<div class="card" style="width:min(380px,94vw)"><h3>Nowe hasło</h3><div class="sub">Ustaw nowe hasło do konta.</div><input id="rnp" class="lin" type="password" autocomplete="new-password" placeholder="nowe hasło (min. 6 znaków)" style="margin-top:10px"><div class="small" id="rmsg" style="min-height:16px;margin-top:6px"></div><div style="display:flex;gap:8px;margin-top:8px"><button class="btn" id="rcx" style="flex:1">Anuluj</button><button class="btn pri" id="rok" style="flex:2">Zapisz hasło</button></div></div>`;
  $("rcx").onclick = closeAccount;
  $("rok").onclick = async () => {
    const p = $("rnp").value || "";
    if (p.length < 6) {
      $("rmsg").textContent = "Hasło: minimum 6 znaków.";
      return;
    }
    $("rok").disabled = true;
    const r = await store.sb.auth.updateUser({ password: p });
    $("rok").disabled = false;
    if (r.error) {
      $("rmsg").textContent = r.error.message;
      return;
    }
    closeAccount();
    toast("Hasło zmienione ✓");
  };
}
function szCard() {
  const m = {};
  R.forEach(r => {
    const v = visits[r.id];
    if (v && v.sz)
      Object.keys(v.sz).forEach(k => {
        (m[k] = m[k] || { hub: r.n, rs: [] }).rs.push(v.sz[k].r || 0);
      });
  });
  const a = Object.keys(m)
    .map(k => ({ k, hub: m[k].hub, r: Math.max(...m[k].rs) }))
    .sort((x, y) => y.r - x.r || x.k.localeCompare(y.k, "pl"));
  if (!a.length)
    return `<div class="card"><h3>Ranking szarlotek</h3><div class="sub">Przy szlakach do schronisk w Polsce zaznacz „Jadłem” i oceń szarlotkę. Tu pojawi się ranking.</div></div>`;
  return (
    `<div class="card"><h3>Ranking szarlotek</h3><div class="sub">Zjedzonych: ${a.length}</div><table>` +
    a.map(x => `<tr><td>${esc(x.k)}</td><td class="r" style="color:var(--warn)">${x.r ? "★".repeat(x.r) : "bez oceny"}</td></tr>`).join("") +
    `</table></div>`
  );
}
/* trzy liczby wybranego roku pod krajobrazem: czego nie ma na szczycie, plus różnica do poprzedniego */
function stFacts(list, sel, W, SE, YE) {
  const i = list.findIndex(x => x.k === sel),
    o = W ? SE[sel] : YE[sel],
    ids = Object.keys(o.p),
    num = n => Math.round(n).toLocaleString("pl-PL"),
    km = W
      ? Object.values(o.p)
          .flat()
          .reduce((q, x) => q + (+x.km || 0), 0)
      : o.km,
    c = new Set(ids.map(id => ((byId[id] || {}).c || "").split(",")[0]).filter(Boolean)).size,
    out = W
      ? [
          [o.d, plur(o.d, "dzień", "dni", "dni")],
          [km && num(km) + " km", "zjechane"],
          [ids.length, plur(ids.length, "ośrodek", "ośrodki", "ośrodków")]
        ]
      : [
          [o.n, plur(o.n, "cel", "cele", "celów")],
          [ids.length, plur(ids.length, "miejsce", "miejsca", "miejsc")],
          [c, plur(c, "kraj", "kraje", "krajów")]
        ],
    prev = list[i - 1];
  if (prev && (!W || !!SE[sel].d === !!SE[prev.k].d)) {
    const d = list[i].val - prev.val;
    out.push([(d > 0 ? "+" : d < 0 ? "−" : "±") + Math.abs(d), `${tr("niż w")} ${prev.lab}`]);
  }
  return stFx(out);
}
const stFx = L =>
  L.filter(x => x[0])
    .slice(0, 4)
    .map(x => `<div><b>${x[0]}</b><span>${x[1]}</span></div>`)
    .join("");
/* „Ja”; only = "rank": zwraca tylko listę moich rankingów i kartę wybranego (statRank) dla renderRank */
function renderStats(only) {
  only = only === "rank";
  if (!only && !viewOn("statystyki")) return renderRank(); // rysuje je show() przy wejściu
  const s = stats(),
    W = MODE === "w";
  const vis = R.filter(r => isVis(r.id));
  const nv = r => visits[r.id].stays.length,
    rt = r => visits[r.id].r || 0,
    hd = r => doneIx(r, visits[r.id]).length;
  const tb = (h, rows) => {
    if (!rows.length) return `<div class="sub">Brak danych. Zaznacz miejsca, w których byłeś.</div>`;
    const key = "m" + MODE + statRank[MODE],
      shown = RKOPEN[key] ? rows : rows.slice(0, 10);
    return `<table><tr>${h.map((x, k) => `<th${k ? ' class="r"' : ""}>${x}</th>`).join("")}</tr>${shown.join("")}</table>${rkMoreBtn(key, rows.length)}`;
  };
  const nm = rkNm,
    stars = rkStars;
  const OPTS = W
    ? [
        ["visits", "Najczęściej odwiedziłem"],
        ["rating", "Najwyżej oceniane"],
        ["kmr", "Najwięcej km przejechanych"],
        ["days", "Najwięcej dni na nartach"],
        ["kmday", "Najwięcej km jednego dnia"],
        ["kmvis", "Najwięcej km w jednej wizycie"],
        ["kmavg", "Najwyższa średnia km dziennie"],
        ["fast", "Najszybsze dni"],
        ["country", "Według kraju"],
        ["year", W ? "Wyjazdy według roku" : "Wizyty według roku"],
        ["groups", "Grupy (domeny narciarskie)"],
        ["cprog", "Postęp w krajach"],
        ["plr", "Polskie ośrodki"]
      ]
    : [
        ["hikerate", "Najwyżej oceniane szlaki"],
        ...(HUBRATE ? [["rating", "Najwyżej oceniane miejsca"]] : []),
        ["hikes", "Najwięcej szlaków"],
        ["country", "Według kraju"],
        ["year", "Odwiedzone miejsca według roku"],
        ["sz", "Szarlotki"],
        ["kgp", "Korona Gór Polski"],
        ["kbp", "Korona Beskidów Polskich"],
        ["ktt", "Turystyczna Korona Tatr"],
        ["stamps", "Pieczątki schronisk (test)"],
        ["cprog", "Postęp w krajach"],
        ["plr", "Polskie szlaki"]
      ];
  if (!OPTS.some(o => o[0] === statRank[MODE])) statRank[MODE] = OPTS[0][0];
  const pick = statRank[MODE];
  const by = {};
  R.forEach(r => {
    const c = r.c.split(",")[0];
    by[c] = by[c] || { t: 0, v: 0, m: 0 };
    by[c].t++;
    if (isVis(r.id)) {
      by[c].v++;
      by[c].m += W ? r.k : hd(r);
    }
  });
  const years = {},
    tm = W ? tripMap(visits) : null /* wyjazd w kilku ośrodkach liczy się raz (10k) */,
    ysT = {};
  let tseq = 0;
  const tkey = st => (tm.has(st) ? "t" + tm.get(st) : "s" + tseq++);
  vis.forEach(r => {
    const seen = new Set();
    visits[r.id].stays.forEach(st => {
      const k = st.y || "bez roku";
      if (W) {
        const q = (ysT[k] = ysT[k] || new Set());
        q.add(tkey(st));
        years[k] = q.size;
      } else if (!seen.has(k)) {
        seen.add(k);
        years[k] = (years[k] || 0) + 1;
      }
    });
  });
  /* sezony narciarskie: wrzesień–grudzień roku X + styczeń–czerwiec X+1 = sezon X/X+1 (ta sama reguła co periodOptions; bez miesiąca = sezon kończący się w danym roku) */
  const seasOf = x => {
    const y = +x.y,
      m = +x.m;
    return y ? (m && m >= 7 ? y : y - 1) : null;
  };
  const SE = {};
  let seNoY = 0;
  if (W)
    vis.forEach(r =>
      visits[r.id].stays.forEach(x => {
        const s = seasOf(x);
        if (s === null) {
          seNoY++;
          return;
        }
        const o = SE[s] || (SE[s] = { p: {}, t: new Set(), n: 0, d: 0, km: 0 });
        (o.p[r.id] = o.p[r.id] || []).push(x);
        o.t.add(tkey(x));
        o.n = o.t.size;
        o.d += +x.d || 0;
        o.km += +x.km || 0;
      })
    );
  const seMo = x => (+x.m ? (+x.m >= 7 ? +x.m - 7 : +x.m + 5) : 99);
  let rankBody = "";
  if (pick === "visits")
    rankBody = tb(
      ["#  Ośrodek", "Wizyty", "Ostatnio"],
      vis
        .slice()
        .sort((a, b) => nv(b) - nv(a) || (lastYear(b.id) || "").localeCompare(lastYear(a.id) || "") || b.k - a.k)
        .map((r, k) => `<tr><td>${k + 1}. ${nm(r)}</td><td class="r">${nv(r)}</td><td class="r">${lastYear(r.id) || "–"}</td></tr>`)
    );
  else if (pick === "hikerate") {
    const hr = [];
    vis.forEach(r => {
      const m = visits[r.id].hr || {};
      Object.keys(m).forEach(i => {
        if (m[i] && r.hikes[i] && !r.hikes[i].del) hr.push({ h: r.hikes[i], i, r, v: m[i] });
      });
    });
    rankBody = tb(
      ["#  Szlak / miejsce", "Ocena"],
      hr
        .sort((a, b) => b.v - a.v || a.h.n.localeCompare(b.h.n, "pl"))
        .map(
          (x, k) =>
            `<tr><td class="rkl" data-id="${esc(x.r.id)}" data-hi="${x.i}">${k + 1}. ${esc(x.h.n)}<div class="small">${esc(x.r.n)}</div></td><td class="r">${stars(x.v)}</td></tr>`
        )
    );
  } else if (pick === "rating")
    rankBody = tb(
      ["#  " + (W ? "Ośrodek" : "Miejsce"), "Ocena"],
      vis
        .filter(r => rt(r))
        .sort((a, b) => rt(b) - rt(a) || (W ? b.k - a.k : hd(b) - hd(a)))
        .map((r, k) => `<tr><td>${k + 1}. ${nm(r)}</td><td class="r">${stars(rt(r))}</td></tr>`)
    );
  else if (pick === "kmr" || pick === "days") {
    const f = pick === "kmr" ? r => visits[r.id].stays.reduce((q, x) => q + (+x.km || 0), 0) : r => visits[r.id].stays.reduce((q, x) => q + (+x.d || 0), 0),
      u = pick === "kmr" ? " km" : "";
    rankBody = tb(
      ["#  Ośrodek", pick === "kmr" ? "Km" : "Dni"],
      vis
        .filter(r => f(r) > 0)
        .sort((a, b) => f(b) - f(a) || a.n.localeCompare(b.n, "pl"))
        .map((r, k) => `<tr><td>${k + 1}. ${nm(r)}</td><td class="r">${Math.round(f(r) * 10) / 10}${u}</td></tr>`)
    );
    if (!vis.some(r => f(r) > 0))
      rankBody = `<div class="sub">${pick === "kmr" ? "Brak km. Pojawią się po imporcie z Apple Health albo po wpisaniu km przy wizytach." : "Brak dni. Dodaj dni narciarskie przy wizytach."}</div>`;
  } else if (pick === "kmday" || pick === "fast" || pick === "kmvis") {
    /* pojedyncze dni z importu (dl) albo wpisane ręcznie wizyty; km/h i km z jednego dnia, km z całej wizyty */
    const dlab = t => {
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t || "");
        return m ? m[3] + "." + m[2] + "." + m[1] : "";
      },
      slab = x => (+x.m ? MONTHS[+x.m - 1] + " " : "") + (x.y || ""),
      E = [];
    vis.forEach(r =>
      visits[r.id].stays.forEach(x => {
        if (pick === "kmvis") {
          if (+x.km > 0) E.push({ r, v: +x.km, l: slab(x) + (+x.d ? " · " + x.d + " " + plur(+x.d, "dzień", "dni", "dni") : "") });
          return;
        }
        const key = pick === "fast" ? "vm" : "km";
        if (x.dl && x.dl.length)
          x.dl.forEach(d => {
            if (+d[key] > 0) E.push({ r, v: +d[key], l: dlab(d.t) });
          });
        else if (+x[key] > 0 && (pick === "fast" || +x.d === 1)) E.push({ r, v: +x[key], l: slab(x) });
      })
    );
    const u = pick === "fast" ? " km/h" : " km",
      hd2 = pick === "fast" ? "Max km/h" : "Km";
    rankBody = E.length
      ? tb(
          ["#  Ośrodek", hd2],
          E.sort((a, b) => b.v - a.v || a.r.n.localeCompare(b.r.n, "pl")).map(
            (e, k) =>
              `<tr><td>${k + 1}. ${nm(e.r)}${e.l ? `<div class="small">${esc(e.l)}</div>` : ""}</td><td class="r">${Math.round(e.v * 10) / 10}${u}</td></tr>`
          )
        )
      : `<div class="sub">${pick === "fast" ? "Brak prędkości. Pojawią się po imporcie z Apple Health albo po wpisaniu max km/h przy wizytach." : "Brak km. Pojawią się po imporcie z Apple Health albo po wpisaniu km przy wizytach."}</div>`;
  } else if (pick === "kmavg") {
    const E = [];
    vis.forEach(r =>
      visits[r.id].stays.forEach(x => {
        const dl = (x.dl || []).filter(d => +d.km > 0),
          n = dl.length || +x.d || 0,
          km = dl.length ? dl.reduce((q, d) => q + +d.km, 0) : +x.km || 0;
        if (n > 0 && km > 0) E.push({ r, v: km / n, l: (+x.m ? MONTHS[+x.m - 1] + " " : "") + (x.y || "") + " · " + n + " " + plur(n, "dzień", "dni", "dni") });
      })
    );
    rankBody = E.length
      ? tb(
          ["#  Ośrodek", "Km / dzień"],
          E.sort((a, b) => b.v - a.v || a.r.n.localeCompare(b.r.n, "pl")).map(
            (e, k) => `<tr><td>${k + 1}. ${nm(e.r)}<div class="small">${esc(e.l)}</div></td><td class="r">${Math.round(e.v * 10) / 10} km</td></tr>`
          )
        )
      : `<div class="sub">Brak km. Pojawią się po imporcie z Apple Health albo po wpisaniu km przy wizytach.</div>`;
  } else if (pick === "plr") {
    const PL = R.filter(r => r.c.split(",")[0] === "PL");
    if (W) {
      const L = PL.filter(r => isVis(r.id)).sort((a, b) => (visits[b.id].r || 0) - (visits[a.id].r || 0) || nv(b) - nv(a) || b.k - a.k);
      rankBody = L.length
        ? `<div class="sub">${L.length} / ${PL.length}</div>` +
          tb(
            ["#  Ośrodek", "Ocena", "Wizyty"],
            L.map((r, k) => `<tr><td>${k + 1}. ${nm(r)}</td><td class="r">${stars(visits[r.id].r || 0)}</td><td class="r">${nv(r)}</td></tr>`)
          )
        : `<div class="sub">Nie masz jeszcze zaznaczonych polskich ośrodków.</div>`;
    } else {
      const L = [];
      PL.forEach(r => {
        const v = visits[r.id];
        if (!v) return;
        doneIx(r, v).forEach(i => L.push({ r, i, h: r.hikes[i], s: (v.hr && v.hr[i]) || 0 }));
      });
      rankBody = L.length
        ? tb(
            ["#  Szlak / miejsce", "Ocena"],
            L.sort((a, b) => b.s - a.s || a.h.n.localeCompare(b.h.n, "pl")).map(
              (x, k) =>
                `<tr><td class="rkl" data-id="${esc(x.r.id)}" data-hi="${x.i}">${k + 1}. ${esc(x.h.n)}<div class="small">${esc(x.r.n)}</div></td><td class="r">${stars(x.s)}</td></tr>`
            )
          )
        : `<div class="sub">Nie masz jeszcze odhaczonych polskich szlaków.</div>`;
    }
  } else if (pick === "hikes")
    rankBody = tb(
      ["#  Miejsce", "Szlaki"],
      vis
        .filter(r => hd(r))
        .sort((a, b) => hd(b) - hd(a))
        .map((r, k) => `<tr><td>${k + 1}. ${nm(r)}</td><td class="r">${hd(r)} / ${r.hikes.length}</td></tr>`)
    );
  else if (pick === "country")
    rankBody = tb(
      ["Kraj", "Byłem", W ? "Trasy" : "Szlaki"],
      Object.keys(by)
        .sort((a, b) => by[b].v - by[a].v || by[b].t - by[a].t)
        .map(c => `<tr><td>${esc(cname(c))}</td><td class="r">${by[c].v} / ${by[c].t}</td><td class="r">${Math.round(by[c].m)}${W ? " km" : ""}</td></tr>`)
    );
  else if (pick === "year")
    rankBody = tb(
      ["Rok", W ? "Wyjazdy" : "Miejsca"],
      Object.keys(years)
        .sort()
        .reverse()
        .map(
          y =>
            `<tr><td>${y}</td><td class="r">${years[y]} ${W ? plur(years[y], "wyjazd", "wyjazdy", "wyjazdów") : plur(years[y], "miejsce", "miejsca", "miejsc")}</td></tr>`
        )
    );
  let rankCard =
    pick === "sz"
      ? szCard()
      : pick === "kgp"
        ? kgpCard()
        : pick === "kbp"
          ? kbpCard()
          : pick === "ktt"
            ? kttCard()
            : pick === "stamps"
              ? stampCard()
              : pick === "groups"
                ? groupsHtml()
                : `<div class="card">${rankBody}</div>`;
  const planned = R.filter(r => isPlan(r.id)).length;
  const mx = (L, f) => L.reduce((m, r) => (!m || f(r) > f(m) ? r : m), null),
    shortN = r => esc(sname(r).length > 22 ? sname(r).slice(0, 21) + "…" : sname(r));
  const cCnt = {};
  vis.forEach(r =>
    r.c.split(",").forEach(c => {
      cCnt[c] = (cCnt[c] || 0) + 1;
    })
  );
  const favC = Object.keys(cCnt).sort((a, b) => cCnt[b] - cCnt[a])[0];
  const hi = W
      ? mx(
          vis.filter(r => r.e),
          r => r.e
        )
      : null,
    bigR = W ? mx(vis, r => r.k) : null,
    yr = String(new Date().getFullYear());
  const cards = W
    ? [
        [hi ? hi.e + " m" : "–", hi ? "najwyżej: " + shortN(hi) : "najwyższy punkt"],
        [bigR ? Math.round(bigR.k) + " km" : "–", bigR ? "największy: " + shortN(bigR) : "największy ośrodek"],
        [favC ? cCnt[favC] : "–", favC ? "najczęściej: " + esc(cname(favC)) : "ulubiony kraj"],
        [planned, "w planach"]
      ]
    : [
        [
          R.reduce((q, r) => {
            const v = visits[r.id];
            if (!v) return q;
            const only = v.stays.length && v.stays.every(x => x.y === yr);
            return q + doneIx(r, v).filter(i => (v.hd && v.hd[i] ? hikeDates(v.hd[i]).some(x => x.startsWith(yr)) : only)).length;
          }, 0),
          "celów w tym roku"
        ],
        [favC ? cCnt[favC] : "–", favC ? "najczęściej: " + esc(cname(favC)) : "ulubiony kraj"],
        [
          /* tylko w miejscach, w których byłeś albo które planujesz (wcześniej: cała baza) */
          R.reduce((a, r) => {
            const v = visits[r.id];
            return v ? a + liveN(r) - doneIx(r, v).length : a;
          }, 0),
          "celów do zrobienia"
        ],
        [planned, "w planach"]
      ];
  /* postęp w krajach */
  const allC = {};
  R.forEach(r =>
    r.c.split(",").forEach(c => {
      allC[c] = (allC[c] || 0) + 1;
    })
  );
  const bar = (lab, a, b, extra) => {
    const pc = b ? Math.min(100, Math.round((100 * a) / b)) : 0;
    return `<div class="pg${a >= b && b ? " full" : ""}"><div class="pgt"><span>${lab}</span><b>${a}<small> / ${b}</small></b></div><div class="pgb"><i style="width:${pc}%"></i></div>${extra || ""}</div>`;
  };
  const cs = Object.keys(allC).sort((a, b) => (cCnt[b] || 0) / allC[b] - (cCnt[a] || 0) / allC[a] || allC[b] - allC[a]),
    cOpen = !!RKOPEN["pgc" + MODE];
  const cList = cs.filter(c => cCnt[c]),
    cRest = cs.filter(c => !cCnt[c]);
  const cShow = cOpen ? cList.concat(cRest) : cList.length ? cList : cRest.slice(0, 5);
  const cCard = `<div class="card pgc">${cList.length ? "" : `<div class="sub">${W ? "Zaznacz ośrodki, a tu zobaczysz, ile już zaliczyłeś w każdym kraju." : "Zaznacz miejsca, a tu zobaczysz, ile już zaliczyłeś w każdym kraju."}</div>`}${cShow.map(c => bar(esc(cname(c)), cCnt[c] || 0, allC[c])).join("")}${cOpen || cRest.length > (cList.length ? 0 : 5) ? `<button class="btn" id="pgmore" style="width:100%;margin-top:8px">${cOpen ? "Pokaż tylko moje kraje" : "Pokaż wszystkie kraje (" + cs.length + ")"}</button>` : ""}</div>`;
  if (pick === "cprog") rankCard = cCard;
  if (only) return { OPTS, rankCard };
  /* góry: zimą szczyt = sezon (wysokość: dni na nartach, bez dni liczba ośrodków), latem szczyt = rok (liczba szlaków, bez szlaków liczba miejsc) */
  const cell = (v, l) => `<div><b>${v}</b><span>${l}</span></div>`,
    num = n => Math.round(n).toLocaleString("pl-PL"),
    place = (r, lines, val, part) =>
      `<button type="button" class="smt-li rkl${part != null ? " wbar" : ""}" data-id="${esc(r.id)}"${part != null ? ` style="--p:${Math.max(2, Math.round(part * 100))}%"` : ""}><span><b>${esc(sname(r))}</b>${mrest(r) ? `<small>${esc(mrest(r))}</small>` : ""}${lines.map(l => `<small>${l}</small>`).join("")}</span>${val ? `<i>${val}</i>` : ""}</button>`;
  const resortsTxt = n => `${n} ${plur(n, "ośrodek", "ośrodki", "ośrodków")}`,
    placesTxt = n => `${n} ${plur(n, "miejsce", "miejsca", "miejsc")}`,
    trailsTxt = n => `${n} ${plur(n, "cel", "cele", "celów")}`,
    daysTxt = n => `${n} ${plur(n, "dzień", "dni", "dni")}`;
  let list = [],
    YE = {},
    noDate = 0;
  if (W) {
    const keys = Object.keys(SE)
        .map(Number)
        .sort((a, b) => a - b),
      anyD = keys.some(k => SE[k].d > 0);
    list = keys.map(k => {
      const o = SE[k],
        n = Object.keys(o.p).length,
        sh = String(k).slice(2) + "/" + String(k + 1).slice(2),
        head = o.d && anyD ? daysTxt(o.d) : resortsTxt(n);
      return {
        k,
        lab: sh,
        aria: "Sezon " + k + "/" + String(k + 1).slice(2),
        val: anyD && o.d ? o.d : n,
        peak: !anyD ? String(n) : o.d ? String(o.d) : n + " ośr.",
        head,
        sub: `<span>sezon</span> ${k}/${String(k + 1).slice(2)}`
      };
    });
  } else {
    const yOf = k =>
      YE[k] || (YE[k] = { p: {}, n: 0, km: 0 }); /* szlak z datą liczy się w roku z daty, bez daty tylko gdy wszystkie pobyty są z jednego roku */
    R.forEach(r => {
      const v = visits[r.id];
      if (!v) return;
      const ys = [...new Set((v.stays || []).map(x => x.y).filter(Boolean))];
      if (isVis(r.id))
        v.stays.forEach(x => {
          if (!x.y) return;
          const o = yOf(x.y);
          o.p[r.id] = o.p[r.id] || 0;
          o.km += +x.km || 0;
        });
      doneIx(r, v).forEach(i => {
        const d = v.hd && v.hd[i] ? [...new Set(hikeDates(v.hd[i]).map(x => x.slice(0, 4)))].filter(x => +x) : [],
          at = d.length ? d : ys.length === 1 && v.stays.every(x => x.y === ys[0]) ? ys : [];
        if (!at.length) noDate++;
        at.forEach(y => {
          const o = yOf(y);
          o.p[r.id] = (o.p[r.id] || 0) + 1;
          o.n++;
          (o.c = o.c || []).push({ r, i });
        });
      });
    });
    const keys = Object.keys(YE)
        .map(Number)
        .sort((a, b) => a - b),
      anyT = keys.some(k => YE[k].n > 0);
    list = keys.map(k => {
      const o = YE[k],
        n = Object.keys(o.p).length;
      return {
        k,
        lab: String(k),
        aria: "Rok " + k,
        val: anyT ? o.n : n,
        peak: String(anyT ? o.n : n),
        head: anyT ? trailsTxt(o.n) : placesTxt(n),
        sub: `<span>lato</span> ${k}`
      };
    });
  }
  const sel = list.some(x => x.k === STSEL[MODE]) ? STSEL[MODE] : list.length ? list[list.length - 1].k : null,
    cur = list.find(x => x.k === sel),
    per = cur && W ? periodOptions().find(x => x.v === "s" + sel) : null;
  const multi = list.length > 1,
    vsum = r => (W ? r.k : hd(r)),
    best = vis.slice().sort((a, b) => vsum(b) - vsum(a) || a.n.localeCompare(b.n, "pl")),
    bval = r => (W ? num(r.k) + " km tras" : hd(r) ? trailsTxt(hd(r)) : "");
  STM = {
    list: multi ? list : [],
    sel,
    SE,
    YE,
    per,
    top: multi ? [] : best.slice(0, 3).map(r => ({ id: r.id, n: sname(r), val: W ? num(r.k) + " km" : bval(r) }))
  };
  let season = "";
  if (cur) {
    const o = W ? SE[sel] : YE[sel],
      kmOf = r => o.p[r.id].reduce((q, x) => q + (+x.km || 0), 0),
      val = r => (W ? kmOf(r) : o.p[r.id]),
      pl = R.filter(r => r.id in o.p).sort((a, b) =>
        W
          ? Math.min(...o.p[a.id].map(seMo)) - Math.min(...o.p[b.id].map(seMo)) || a.n.localeCompare(b.n, "pl")
          : val(b) - val(a) || a.n.localeCompare(b.n, "pl")
      ),
      sum = pl.reduce((q, r) => q + val(r), 0),
      cut = RKOPEN["se" + MODE] ? pl : pl.slice(0, 8);
    season = `<h2 class="st-h">${tr(W ? "Gdzie w tym sezonie" : "Gdzie w tym roku")}</h2><div class="smt-list">${cut
      .map(r =>
        place(
          r,
          W
            ? o.p[r.id]
                .slice()
                .sort((a, b) => seMo(a) - seMo(b))
                .map(x => (+x.m ? MONTHS[+x.m - 1] : x.y) + (+x.d ? " · " + daysTxt(+x.d) : ""))
            : [],
          val(r) ? (W ? num(val(r)) + " km" : trailsTxt(val(r))) : "",
          sum && pl.length > 1 ? val(r) / sum : null
        )
      )
      .join(
        ""
      )}</div>${pl.length > 8 ? `<button type="button" class="plnk" data-semore>${RKOPEN["se" + MODE] ? "Pokaż mniej" : "Pokaż wszystkie (" + pl.length + ")"}</button>` : ""}`;
    if (multi)
      season += `<h2 class="st-h">${tr(W ? "Sezon po sezonie" : "Rok po roku")}</h2><table class="st-tab"><tr>${(W ? ["Sezon", "Dni", "Km", "Ośrodki"] : ["Rok", "Cele", "Miejsca", "Kraje"]).map(x => `<th scope="col">${x}</th>`).join("")}</tr>${list
        .slice()
        .reverse()
        .map(x => {
          const q = W ? SE[x.k] : YE[x.k],
            ids = Object.keys(q.p),
            c = W ? [q.d, Math.round(q.km), ids.length] : [q.n, ids.length, new Set(ids.map(id => byId[id].c.split(",")[0])).size];
          return `<tr${x.k === sel ? ' class="on"' : ""}><td><button type="button" data-sk="${x.k}" aria-label="${x.aria}">${x.lab}</button></td>${c.map(n => `<td>${n ? num(n) : "–"}</td>`).join("")}</tr>`;
        })
        .join("")}</table>`;
    const b1 =
        per || (!W && !RO) ? `<button type="button" class="btn smt-share">${IC.share || IC.ext}${tr(W ? "Udostępnij sezon" : "Udostępnij rok")}</button>` : "",
      b2 = W ? `<button type="button" class="btn senmap" data-s="${sel}">${IC.map}${tr("Na mapie")}</button>` : "";
    season += `<div class="st-act">${b1}${b2}</div>`;
  } else if (best.length)
    season = `<h2 class="st-h">${tr(W ? "Twoje ośrodki" : "Twoje miejsca")}</h2><div class="smt-list">${best
      .slice(0, 5)
      .map(r => place(r, [], bval(r)))
      .join("")}</div>`;
  if (W && !multi && !RO)
    season += `<button type="button" class="st-imp"><span><b>${tr("Masz to w innej aplikacji?")}</b><small>${tr("Wczytaj, a góry pokażą Twoje sezony")}</small></span>${IC.chev}</button>`;
  const noYear = W ? seNoY : noDate,
    view = $("v-statystyki"),
    top = view.scrollTop,
    nC = Object.keys(cCnt).length,
    nT = W ? 0 : vis.reduce((q, r) => q + hd(r), 0);
  $("stsc").innerHTML =
    `<div class="smt smt-${MODE}${multi ? "" : " none"}"><div class="smt-scroll"></div>${best.length ? "" : `<div class="smt-h"><b>${tr(W ? "Tu wyrosną Twoje sezony" : "Tu wyrosną Twoje góry")}</b></div>`}</div>`;
  const facts = cur
    ? stFacts(list, sel, W, SE, YE)
    : stFx([
        [vis.length, W ? plur(vis.length, "ośrodek", "ośrodki", "ośrodków") : plur(vis.length, "miejsce", "miejsca", "miejsc")],
        [nC, plur(nC, "kraj", "kraje", "krajów")],
        W ? [hi && hi.e + " m", "najwyżej"] : [nT, plur(nT, "cel", "cele", "celów")]
      ]);
  $("stats").innerHTML = `${facts ? `<div class="smt-row">${facts}</div>` : ""}${season}${
    !best.length && !RO ? `<button type="button" class="btn pri smt-add">Dodaj wizytę</button>` : ""
  }${noYear ? `<div class="st-note"><span>${W ? "Wizyty bez roku" : "Szlaki bez daty"}</span> · ${noYear}</div>` : ""}
    ${goalsHtml()}<h2 class="st-h">Od początku</h2><div class="st-rows">${cards.map(c => `<div class="smt-li"><span><b>${c[1]}</b></span><i>${c[0]}</i></div>`).join("")}</div>${skdStatRow()}`;
  stMountain();
  view.scrollTop = top;
  renderRank();
}
/* przyciski w „Ja”: jeden nasłuch, dane z STM */
$("v-statystyki").addEventListener("click", e => {
  const hit = s => e.target.closest(s);
  const k = hit("[data-sk]");
  if (k) {
    STSEL[MODE] = +k.dataset.sk;
    renderStats();
    return;
  }
  if (hit(".smt-share")) return void (MODE === "w" ? openShare("gory", STM.per) : openShare("rok", STM.sel));
  if (hit(".smt-add")) return void openQuickVisit();
  if (hit(".st-imp")) return void openHealthImport();
  if (hit("[data-semore]")) {
    RKOPEN["se" + MODE] = !RKOPEN["se" + MODE];
    renderStats();
    return;
  }
  const pk = hit(".rks-pk [data-id]");
  if (pk) return void rkOpen(pk);
  const sm = hit(".senmap");
  if (sm) {
    const o = STM.SE[sm.dataset.s];
    if (!o) return;
    const items = routeOrder(R.filter(r => o.p[r.id]).map(r => ({ r, stays: o.p[r.id] })));
    OUTF = new Set(items.map(i => i.r.id));
    SEAROUTE = { set: OUTF, items };
    show("mapa");
    try {
      renderAll();
    } catch (e) {}
    setTimeout(() => rtFit(items), 150);
    const s = +sm.dataset.s;
    toast(
      "Sezon " +
        s +
        "/" +
        String(s + 1).slice(2) +
        ": " +
        items.length +
        " " +
        plur(items.length, "ośrodek", "ośrodki", "ośrodków") +
        " w kolejności wizyt (Pokaż wszystko = reset)"
    );
  }
});
/* ogólne zgłoszenie błędu lub pomysłu (trafia do tabeli suggestions, jak inne zgłoszenia) */
function openBugReport() {
  const can = SBC && store && store.sb && store.uid;
  ovBox().innerHTML = `<div class="card" style="width:min(440px,94vw)"><h3>Zgłoś błąd lub pomysł</h3>
    ${
      can
        ? `<textarea id="bgt" rows="5" maxlength="1500" placeholder="Np. po kliknięciu X dzieje się Y…" style="width:100%;margin-top:8px"></textarea>
    <div style="display:flex;gap:8px;margin-top:10px"><button class="btn" id="bgc" style="flex:1">Anuluj</button><button class="btn pri" id="bgs" style="flex:2">Wyślij</button></div><div class="small" id="bgm" style="margin-top:6px"></div>`
        : `<div class="sub" style="margin-top:8px">Żeby wysłać zgłoszenie, zaloguj się (ikona osób u góry).</div><button class="btn" id="bgc" style="width:100%;margin-top:10px">Zamknij</button>`
    }</div>`;
  $("bgc").onclick = closeAccount;
  const t = $("bgt");
  if (!t) return;
  setTimeout(() => t.focus(), 50);
  $("bgs").onclick = async () => {
    const v = t.value.trim();
    if (v.length < 3) {
      $("bgm").textContent = "Napisz kilka słów.";
      return;
    }
    $("bgs").disabled = true;
    try {
      const { error } = await store.sb.from("suggestions").insert({
        user_id: store.uid,
        username: (store.prof && store.prof.username) || store.name || "",
        mode: MODE,
        name: ("Zgłoszenie: " + v.split("\n")[0]).slice(0, 120),
        country: "",
        note: (v + " · " + APPV + " · " + navigator.userAgent.slice(0, 160)).slice(0, 1900)
      });
      if (error) throw error;
      closeAccount();
      toast("Wysłano, dzięki!");
      track("zgloszenie");
    } catch (e) {
      $("bgs").disabled = false;
      $("bgm").textContent = "Nie udało się wysłać. Spróbuj jeszcze raz.";
    }
  };
}
/* analityka: anonimowa (GoatCounter, bez cookies). Pusta nazwa = wyłączona. */
const GC = "";
function track(ev) {
  try {
    if (!GC || !window.goatcounter || !window.goatcounter.count) return;
    window.goatcounter.count({ path: "ev-" + ev, title: ev, event: true });
  } catch (e) {}
}
if (GC && !/localhost|127\.0\.0\.1/.test(location.hostname)) {
  const sc = document.createElement("script");
  sc.async = true;
  sc.src = "https://gc.zgo.at/count.js";
  sc.dataset.goatcounter = "https://" + GC + ".goatcounter.com/count";
  document.head.append(sc);
}
