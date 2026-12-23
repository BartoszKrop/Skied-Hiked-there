/* === konto, znajomi (overlay), podsumowania/statystyki, zgłoszenie błędu, analityka === */
function openFriends(top) {
  /* top === true: od góry (zmiana zakładki); inaczej zachowaj przewinięcie, gdy ekran już jest otwarty */
  const ov = ovBox(),
    fr = SOC.ov === "friends",
    old = fr && top !== true ? ov.querySelector(".fbody") : null,
    st = old ? old.scrollTop : 0,
    h = friendsCard();
  SETBK = null;
  SOC.ov = "friends";
  ov.innerHTML = h;
  ov.classList.toggle("full", h.includes("fcard"));
  bindFriends();
  if (st) {
    const nb = ov.querySelector(".fbody");
    if (nb) nb.scrollTop = st;
  }
  if (!fr)
    try {
      history.pushState({ fov: 1 }, "");
    } catch (e) {} // systemowe „wstecz" zamyka pełnoekranowych Obserwowanych
}
window.addEventListener("popstate", () => {
  if (closeAccount.pop) {
    closeAccount.pop = 0;
    /* cofnięty wpis historii ma adres zakładki sprzed ustawień: bez tego klik w dolne menu wracał na starą zakładkę */
    if (!RO && show._t && location.hash !== "#" + show._t) history.replaceState(history.state, "", "#" + show._t);
    return;
  }
  if (PC.open || PC.pop) return;
  if (SETBK || SOC.ov === "friends" || SOC.ov === "account") closeAccount();
});
/* „Profil i ustawienia”: pełny ekran ze stałym nagłówkiem (wyjście zawsze widoczne), przewija się tylko treść; systemowe „wstecz” zamyka */
/* zwijanie sekcji ustawień (.sh + następny element); przy każdym wejściu wszystko zwinięte (widok ogólny), w poradniku rozwinięte */
function setFold(ov) {
  let open = [];
  try {
    open = JSON.parse(localStorage.getItem("skibeen.open") || "[]");
  } catch (e) {}
  ov.querySelectorAll(".fbody .sh").forEach(h => {
    const box = h.nextElementSibling;
    if (!box) return;
    const k = box.querySelector("#lemail")
      ? "acc"
      : box.querySelector("#accsw")
        ? "look"
        : box.querySelector("#uname")
          ? "acc"
          : box.querySelector("#mlseg")
            ? "map"
            : box.querySelector("#tourbtn")
              ? "tools"
              : "app";
    const set = off => {
      box.hidden = off;
      h.setAttribute("aria-expanded", String(!off));
    };
    h.setAttribute("role", "button");
    h.tabIndex = 0;
    set(!document.querySelector(".tourcard"));
    h.onclick = () => {
      const off = !box.hidden;
      set(off);
      open = open.filter(x => x !== k);
      if (!off) open.push(k);
      try {
        localStorage.setItem("skibeen.open", JSON.stringify(open));
      } catch (e) {}
    };
    h.onkeydown = e => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        h.click();
      }
    };
  });
}
function openAccount() {
  const was = SOC.ov === "account" ? document.querySelector("#acctov .setf .fbody") : null,
    bk = was ? setSnap(was) : SETBK,
    st = bk ? bk.top : 0;
  const ov = ovBox();
  SETBK = null;
  SOC.ov = "account";
  ov.innerHTML = `<div class="card fcard setf"><div class="fhd"><button type="button" class="fback ovx" aria-label="Zamknij"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><h3>Profil i ustawienia</h3></div><div class="fbody">${accountCard()}${settingsCard()}</div></div>`;
  {
    const pr = ov.querySelector(".fbody .prow"),
      lk = ov.querySelector("#lookbox");
    if (pr && lk) pr.after(lk);
  } // wygląd zaraz pod profilem, konto i prywatność niżej
  ov.classList.add("full");
  setFold(ov);
  if (bk)
    ov.querySelectorAll(".fbody .sh").forEach((h, i) => {
      if (!bk.open[i] || !h.nextElementSibling) return;
      h.nextElementSibling.hidden = false;
      h.setAttribute("aria-expanded", "true");
    });
  bindAccount();
  bindSettings();
  const cl = $("lclose");
  if (cl) cl.onclick = closeAccount;
  if (st) ov.querySelector(".fbody").scrollTop = st;
  if (!(history.state && history.state.fov) && !document.querySelector(".tourcard"))
    try {
      history.pushState({ fov: 1 }, "");
    } catch (e) {}
}
/* wyjście z ustawień i okien nad nimi od razu do aplikacji (dolne menu, przewodnik, przejście do miejsca, wylogowanie) */
function leaveAccount() {
  if (SETBK) {
    SETBK = null;
    SOC.ov = "account";
  }
  closeAccount();
}
function closeAccount() {
  if (SETBK) return openAccount(); // zamknięte okno otwarte z ustawień: z powrotem do ustawień
  if (SOC.ov === "friends") {
    SOC.newFol.clear();
    try {
      updFbdg();
    } catch (e) {}
  }
  if ((SOC.ov === "friends" || SOC.ov === "account") && history.state && history.state.fov) {
    SOC.ov = "";
    closeAccount.pop = 1;
    try {
      history.back();
    } catch (e) {
      closeAccount.pop = 0;
    }
  }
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
  if (ai) ai.onclick = openAi;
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
      $("lgs").textContent = tr(
        up
          ? "Wybierz nick, żeby inni mogli Cię znaleźć, i podaj e-mail oraz hasło."
          : "Podaj e-mail i hasło. Dzięki temu masz te same dane na telefonie i komputerze."
      );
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
let comKind = { cv: "h", cp: "h" }; /* ranking społeczności latem: h = szlaki (domyślnie), p = miejsca */
function renderStats() {
  const s = stats(),
    W = MODE === "w";
  const vis = R.filter(r => isVis(r.id));
  const nv = r => visits[r.id].stays.length,
    rt = r => visits[r.id].r || 0,
    hd = r => Object.keys(visits[r.id].done).length;
  const tb = (h, rows) => {
    if (!rows.length) return `<div class="sub">Brak danych. Zaznacz miejsca, w których byłeś.</div>`;
    const key = statScope + MODE + statRank[statScope === "c" ? "c" + MODE : MODE],
      open = !!RKOPEN[key],
      tot = rows.length,
      shown = open ? rows : rows.slice(0, 10);
    return `<table><tr>${h.map((x, k) => `<th${k ? ' class="r"' : ""}>${x}</th>`).join("")}</tr>${shown.join("")}</table>${tot > 10 ? `<button class="btn" id="rkmore" data-k="${key}" style="width:100%;margin-top:8px">${open ? "Pokaż tylko top 10" : "Pokaż wszystkie (" + tot + ")"}</button>` : ""}`;
  };
  const nm = r => `<span class="rkl" data-id="${esc(r.id)}">${flag(r.c.split(",")[0])} ${esc(r.n)}</span>`;
  const stars = n => (n ? `<span style="color:var(--warn)">${"★".repeat(n)}</span>` : `<span class="small">bez oceny</span>`);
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
  const COPTS = W
    ? [
        ["cv", "Najpopularniejsze"],
        ["cp", "Najczęściej planowane"],
        ["cr", "Najwyżej oceniane"],
        ["cn", "Najwięcej ocen"],
        ["ck", "Najwięcej km jednego dnia"],
        ["cpl", "Polskie ośrodki"]
      ]
    : [
        ["ch", "Najwyżej oceniane szlaki"],
        ["cv", "Najpopularniejsze"],
        ["cp", "Najczęściej planowane"],
        ...(HUBRATE
          ? [
              ["cr", "Najwyżej oceniane miejsca"],
              ["cn", "Najwięcej ocen miejsc"]
            ]
          : []),
        ["chn", "Najwięcej ocen szlaków"],
        ["cs", "Szarlotki (ranking ogólny)"],
        ["cpl", "Polskie szlaki"]
      ];
  const com = statScope === "c" && SBC && store && store.sb && !RO,
    OP = com ? COPTS : OPTS,
    ck = "c" + MODE;
  if (com) {
    const old = statRank[ck],
      lg = { chv: "cv", chp: "cp", cw: "cv" }[old];
    if (lg) {
      if (!W) comKind[lg] = old === "cw" ? "p" : "h";
      statRank[ck] = lg;
    }
  }
  if (!OP.some(o => o[0] === statRank[com ? ck : MODE])) statRank[com ? ck : MODE] = OP[0][0];
  const pick = statRank[com ? ck : MODE];
  if (com) loadCommunity();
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
  const SE = {},
    seLab = s => "Sezon " + s + "/" + String(s + 1).slice(2);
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
  const seBody = () => {
    const all = Object.keys(SE)
        .map(Number)
        .sort((a, b) => b - a),
      sOpen = !!RKOPEN["seall"],
      ks = sOpen ? all : all.slice(0, 5),
      anyD = all.some(k => SE[k].d > 0),
      anyK = all.some(k => SE[k].km > 0),
      nc = 3 + (anyD ? 1 : 0) + (anyK ? 1 : 0);
    if (!ks.length) return `<div class="sub">Brak danych. Dodaj wizyty z rokiem (i najlepiej miesiącem), a zobaczysz je pogrupowane w sezony.</div>`;
    return `<table><tr><th>Sezon</th><th class="r">Ośrodki</th><th class="r">Wyjazdy</th>${anyD ? `<th class="r">Dni</th>` : ""}${anyK ? `<th class="r">Km</th>` : ""}</tr>${ks
      .map(s => {
        const o = SE[s],
          ids = Object.keys(o.p),
          open = !!RKOPEN["se" + s];
        const row = `<tr class="serow" data-s="${s}"><td>${open ? "▾" : "▸"} <b>${seLab(s)}</b></td><td class="r">${ids.length}</td><td class="r">${o.n}</td>${anyD ? `<td class="r">${o.d || "–"}</td>` : ""}${anyK ? `<td class="r">${o.km ? Math.round(o.km) : "–"}</td>` : ""}</tr>`;
        if (!open) return row;
        const pl = R.filter(r => o.p[r.id]).sort((a, b) => Math.min(...o.p[a.id].map(seMo)) - Math.min(...o.p[b.id].map(seMo)) || a.n.localeCompare(b.n, "pl"));
        return (
          row +
          `<tr class="sedet"><td colspan="${nc}">${pl
            .map(
              r =>
                `<div class="seplace">${nm(r)}${(() => {
                  const L = o.p[r.id].slice().sort((a, b) => seMo(a) - seMo(b)),
                    pl = x => (+x.m ? MONTHS[+x.m - 1] + " " : "") + x.y + (+x.d ? " · " + x.d + " " + plur(+x.d, "dzień", "dni", "dni") : "");
                  return `<div class="small">${L.map(x => pl(x) + (+x.km ? " · " + Math.round(+x.km) + " km" : "")).join("<br>")}</div>`;
                })()}</div>`
            )
            .join(
              ""
            )}<div style="display:flex;gap:8px;margin-top:8px"><button class="btn pri senmap" data-s="${s}" style="flex:1">Pokaż na mapie (${pl.length})</button><button class="btn senimg" data-s="${s}" style="flex:1">${IC.img} Obraz sezonu</button></div></td></tr>`
        );
      })
      .join(
        ""
      )}</table>${all.length > 5 ? `<button class="btn" id="semore" style="width:100%;margin-top:8px">${sOpen ? "Pokaż tylko 5 ostatnich" : "Pokaż wszystkie (" + all.length + ")"}</button>` : ""}${seNoY ? `<div class="small" style="margin-top:8px">Wizyty bez roku (${seNoY}) nie należą do żadnego sezonu.</div>` : ""}`;
  };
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
            `<tr><td class="rkl" data-id="${esc(x.r.id)}" data-hi="${x.i}">${k + 1}. ${esc(x.h.n)}<div class="small">${flag(x.r.c.split(",")[0])} ${esc(x.r.n)}</div></td><td class="r">${stars(x.v)}</td></tr>`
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
        Object.keys(v.done || {}).forEach(i => {
          if (r.hikes[i] && !r.hikes[i].del) L.push({ r, i, h: r.hikes[i], s: (v.hr && v.hr[i]) || 0 });
        });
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
        .map(
          c =>
            `<tr><td>${flag(c)} ${esc(cname(c))}</td><td class="r">${by[c].v} / ${by[c].t}</td><td class="r">${Math.round(by[c].m)}${W ? " km" : ""}</td></tr>`
        )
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
  if (com) {
    const cm = COM[MODE],
      pl = x => plur(x, "osoba", "osoby", "osób"),
      ctb = (h, rows, empty) => (rows.length ? tb(h, rows) : `<div class="sub">${empty}</div>`);
    const hikePop = k => {
      const ch = COMH;
      if (!ch) return skel(6);
      if (ch.err) return `<div class="sub">Ranking szlaków wymaga uruchomienia pliku social10.sql w Supabase.</div>`;
      const rows = [];
      R.forEach(r => {
        const m = ch[r.id] || {};
        Object.keys(m).forEach(i => {
          if (r.hikes[i] && !r.hikes[i].del && m[i][k] > 0) rows.push({ h: r.hikes[i], i, r, n: m[i][k], o: m[i][k === "v" ? "p" : "v"] });
        });
      });
      return ctb(
        ["#  Szlak / miejsce", k === "v" ? "Byli" : "Planują"],
        rows
          .sort((a, b) => b.n - a.n || b.o - a.o || a.h.n.localeCompare(b.h.n, "pl"))
          .slice(0, 50)
          .map(
            (x, i) =>
              `<tr><td class="rkl" data-id="${esc(x.r.id)}" data-hi="${x.i}">${i + 1}. ${esc(x.h.n)}<div class="small">${flag(x.r.c.split(",")[0])} ${esc(x.r.n)}</div></td><td class="r">${x.n} ${pl(x.n)}</td></tr>`
          ),
        k === "v" ? "Jeszcze nikt nie odhaczył tu szlaków." : "Jeszcze nikt nie zaplanował tu szlaków."
      );
    };
    if (!cm) rankBody = skel(6);
    else if (pick === "ck") {
      if (!COMK) rankBody = skel(6);
      else if (COMK.err) rankBody = `<div class="sub">Ten ranking wymaga uruchomienia pliku social13.sql w Supabase.</div>`;
      else
        rankBody = ctb(
          ["#  Ośrodek", "Km"],
          COMK.filter(x => byId[x.pid])
            .sort((a, b) => b.km - a.km)
            .slice(0, 50)
            .map((x, i) => `<tr><td>${i + 1}. ${nm(byId[x.pid])}</td><td class="r">${Math.round(x.km * 10) / 10} km</td></tr>`),
          "Jeszcze nikt nie ma zapisanych km z jednego dnia."
        );
    } else if (pick === "cpl" && !cm.err) {
      const PL = R.filter(r => r.c.split(",")[0] === "PL");
      if (W) {
        const rr = RATE[MODE] || {},
          q = r => (rr[r.id] && rr[r.id].n ? rr[r.id].a : 0),
          p = r => (cm[r.id] && cm[r.id].v) || 0;
        rankBody = ctb(
          ["#  Ośrodek", "Średnia", "Byli"],
          PL.filter(r => q(r) || p(r))
            .sort((a, b) => q(b) - q(a) || p(b) - p(a))
            .map(
              (r, i) =>
                `<tr><td>${i + 1}. ${nm(r)}</td><td class="r">${q(r) ? `<span style="color:var(--warn)">★ ${fmtAvg(q(r))}</span>` : "–"}</td><td class="r">${p(r)}</td></tr>`
            ),
          "Jeszcze nikt nie zaznaczył polskich ośrodków."
        );
      } else {
        const L = [];
        PL.forEach(r => {
          const m = RATEH[r.id] || {};
          Object.keys(m).forEach(i => {
            if (r.hikes[i] && !r.hikes[i].del && m[i].n > 0) L.push({ r, i, h: r.hikes[i], a: m[i].a, n: m[i].n });
          });
        });
        rankBody = ctb(
          ["#  Szlak / miejsce", "Średnia"],
          L.sort((a, b) => b.a - a.a || b.n - a.n).map(
            (x, i) =>
              `<tr><td class="rkl" data-id="${esc(x.r.id)}" data-hi="${x.i}">${i + 1}. ${esc(x.h.n)}<div class="small">${esc(x.r.n)}</div></td><td class="r"><span style="color:var(--warn)">★ ${fmtAvg(x.a)}</span> <span class="small">(${x.n})</span></td></tr>`
          ),
          "Jeszcze nikt nie ocenił polskich szlaków."
        );
      }
    } else if (cm.err) rankBody = `<div class="sub">Ranking społeczności nie jest jeszcze włączony. Właściciel apki musi uruchomić plik SQL w Supabase.</div>`;
    else if ((pick === "cv" || pick === "cp") && !W && comKind[pick] === "h") rankBody = hikePop(pick === "cv" ? "v" : "p");
    else if (pick === "cv" || pick === "cp") {
      const k = pick === "cv" ? "v" : "p",
        rows = R.filter(r => cm[r.id] && cm[r.id][k] > 0)
          .sort((a, b) => cm[b.id][k] - cm[a.id][k] || cm[b.id][k === "v" ? "p" : "v"] - cm[a.id][k === "v" ? "p" : "v"] || a.n.localeCompare(b.n, "pl"))
          .slice(0, 50);
      rankBody = ctb(
        ["#  " + (W ? "Ośrodek" : "Miejsce"), pick === "cv" ? "Byli" : "Planują"],
        rows.map((r, i) => `<tr><td>${i + 1}. ${nm(r)}</td><td class="r">${cm[r.id][k]} ${pl(cm[r.id][k])}</td></tr>`),
        pick === "cv" ? "Jeszcze nikt nie zaznaczył tu odwiedzin." : "Jeszcze nikt nie dodał tu planów."
      );
    } else if (pick === "cn") {
      const rr = RATE[MODE] || {},
        rows = R.filter(r => rr[r.id] && rr[r.id].n > 0)
          .sort((a, b) => rr[b.id].n - rr[a.id].n || rr[b.id].a - rr[a.id].a)
          .slice(0, 50);
      rankBody = ctb(
        ["#  " + (W ? "Ośrodek" : "Miejsce"), "Ocen"],
        rows.map((r, i) => `<tr><td>${i + 1}. ${nm(r)}</td><td class="r">${rr[r.id].n} <span class="small">(★ ${fmtAvg(rr[r.id].a)})</span></td></tr>`),
        "Jeszcze nikt nie ocenił miejsc."
      );
    } else if (pick === "chn") {
      const hr = [];
      R.forEach(r => {
        const m = RATEH[r.id] || {};
        Object.keys(m).forEach(i => {
          if (r.hikes[i] && !r.hikes[i].del && m[i].n > 0) hr.push({ h: r.hikes[i], i, r, a: m[i].a, n: m[i].n });
        });
      });
      rankBody = ctb(
        ["#  Szlak / miejsce", "Ocen"],
        hr
          .sort((a, b) => b.n - a.n || b.a - a.a)
          .slice(0, 50)
          .map(
            (x, i) =>
              `<tr><td class="rkl" data-id="${esc(x.r.id)}" data-hi="${x.i}">${i + 1}. ${esc(x.h.n)}<div class="small">${flag(x.r.c.split(",")[0])} ${esc(x.r.n)}</div></td><td class="r">${x.n} <span class="small">(★ ${fmtAvg(x.a)})</span></td></tr>`
          ),
        "Jeszcze nikt nie ocenił szlaków."
      );
    } else if (pick === "cr") {
      const rr = RATE[MODE] || {},
        rows = R.filter(r => rr[r.id] && rr[r.id].n > 0)
          .sort((a, b) => rr[b.id].a - rr[a.id].a || rr[b.id].n - rr[a.id].n)
          .slice(0, 50);
      rankBody = ctb(
        ["#  " + (W ? "Ośrodek" : "Miejsce"), "Średnia"],
        rows.map(
          (r, i) =>
            `<tr><td>${i + 1}. ${nm(r)}</td><td class="r"><span style="color:var(--warn)">★ ${fmtAvg(rr[r.id].a)}</span> <span class="small">(${rr[r.id].n})</span></td></tr>`
        ),
        "Jeszcze nikt nie ocenił miejsc."
      );
    } else if (pick === "cs") {
      const cp = COMP;
      if (!cp) rankBody = skel(6);
      else if (cp.err) rankBody = `<div class="sub">Ranking szarlotek wymaga uruchomienia pliku SQL w Supabase.</div>`;
      else
        rankBody = ctb(
          ["#  Szarlotka", "Średnia"],
          cp
            .slice()
            .sort((a, b) => (a.a == null) - (b.a == null) || (b.a || 0) - (a.a || 0) || b.nr - a.nr || b.ate - a.ate || a.n.localeCompare(b.n, "pl"))
            .map(
              (x, i) =>
                `<tr><td>${i + 1}. ${esc(x.n)}<div class="small">${byId[x.pid] ? esc(byId[x.pid].n) + " · " : ""}jadło: ${x.ate}</div></td><td class="r">${x.a == null ? `<span class="small">bez ocen</span>` : `<span style="color:var(--warn)">★ ${fmtAvg(x.a)}</span> <span class="small">(${x.nr})</span>`}</td></tr>`
            ),
          "Jeszcze nikt nie zaznaczył szarlotki."
        );
    } else {
      const hr = [];
      R.forEach(r => {
        const m = RATEH[r.id] || {};
        Object.keys(m).forEach(i => {
          if (r.hikes[i] && !r.hikes[i].del && m[i].n > 0) hr.push({ h: r.hikes[i], i, r, a: m[i].a, n: m[i].n });
        });
      });
      rankBody = ctb(
        ["#  Szlak / miejsce", "Średnia"],
        hr
          .sort((a, b) => b.a - a.a || b.n - a.n)
          .slice(0, 50)
          .map(
            (x, i) =>
              `<tr><td class="rkl" data-id="${esc(x.r.id)}" data-hi="${x.i}">${i + 1}. ${esc(x.h.n)}<div class="small">${flag(x.r.c.split(",")[0])} ${esc(x.r.n)}</div></td><td class="r"><span style="color:var(--warn)">★ ${fmtAvg(x.a)}</span> <span class="small">(${x.n})</span></td></tr>`
          ),
        "Jeszcze nikt nie ocenił szlaków."
      );
    }
  }
  let rankCard = com
    ? `<div class="card">${rankBody}</div>`
    : pick === "sz"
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
    shortN = r => esc(r.n.length > 22 ? r.n.slice(0, 21) + "…" : r.n);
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
        [favC ? flag(favC) + " " + cCnt[favC] : "–", favC ? "najczęściej: " + esc(cname(favC)) : "ulubiony kraj"],
        [planned, "w planach"]
      ]
    : [
        [
          R.reduce((q, r) => {
            const v = visits[r.id];
            if (!v) return q;
            const only = v.stays.length && v.stays.every(x => x.y === yr);
            return (
              q +
              Object.keys(v.done || {}).filter(i => r.hikes[i] && !r.hikes[i].del && (v.hd && v.hd[i] ? hikeDates(v.hd[i]).some(x => x.startsWith(yr)) : only))
                .length
            );
          }, 0),
          "szlaków w tym roku"
        ],
        [favC ? flag(favC) + " " + cCnt[favC] : "–", favC ? "najczęściej: " + esc(cname(favC)) : "ulubiony kraj"],
        [
          /* tylko w miejscach, w których byłeś albo które planujesz (wcześniej: cała baza) */
          R.reduce((a, r) => {
            const v = visits[r.id];
            return v ? a + (r.hikes || []).filter((h, i) => !h.del && !(v.done && v.done[i])).length : a;
          }, 0),
          "szlaków do zrobienia"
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
  const cCard = `<div class="card pgc">${cList.length ? "" : `<div class="sub">${W ? "Zaznacz ośrodki, a tu zobaczysz, ile już zaliczyłeś w każdym kraju." : "Zaznacz miejsca, a tu zobaczysz, ile już zaliczyłeś w każdym kraju."}</div>`}${cShow.map(c => bar(flag(c) + " " + esc(cname(c)), cCnt[c] || 0, allC[c])).join("")}${cOpen || cRest.length > (cList.length ? 0 : 5) ? `<button class="btn" id="pgmore" style="width:100%;margin-top:8px">${cOpen ? "Pokaż tylko moje kraje" : "Pokaż wszystkie kraje (" + cs.length + ")"}</button>` : ""}</div>`;
  if (!com && pick === "cprog") rankCard = cCard;
  $("stats").innerHTML = `
    <div class="big">${cards.map(c => `<div class="card"><div class="n">${c[0]}</div><div class="l">${c[1]}</div></div>`).join("")}</div>
    ${W ? `<div class="card"><h3>Sezony narciarskie</h3>${seBody()}</div>` : ""}
    <div class="rkwrap"><div class="card rkhead"><h3>Rankingi</h3>${SBC && store && store.sb && !RO ? `<div class="seg" id="rkscope" style="margin-bottom:8px"><button data-s="m" class="${com ? "" : "on"}">Moje</button><button data-s="c" class="${com ? "on" : ""}">Społeczność</button></div>` : ""}${com && !W && (pick === "cv" || pick === "cp") ? `<div class="seg" id="rkkind" style="margin-bottom:8px"><button data-k="h" class="${comKind[pick] === "h" ? "on" : ""}">Szlaki</button><button data-k="p" class="${comKind[pick] === "h" ? "" : "on"}">Miejsca</button></div>` : ""}<select class="sel" id="rkpick">${OP.map(o => `<option value="${o[0]}"${o[0] === pick ? " selected" : ""}>${o[1]}</option>`).join("")}</select></div>
    ${rankCard}</div>
    <!-- #PRZED-PUBLIKACJĄ: zweryfikować prawnie to miejsce i treść licencji (OSM/ODbL, OpenFreeMap, OpenMapTiles, Mapzen/AWS Terrain). Pełna lista w CLAUDE.md. Komentarz niewidoczny dla użytkowników. -->
    <div class="small" style="margin:6px 4px 24px">Ośrodki: © współtwórcy OpenStreetMap / OpenSkiMap (licencja ODbL); długości tras bywają zaniżone tam, gdzie mapowanie jest niepełne. Szlaki letnie to ręcznie wybrana lista orientacyjna, czasy i trudność sprawdź w mapach turystycznych przed wyjściem.</div>
    <div class="small" style="margin:-14px 4px 24px">Mapy: © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener" style="color:var(--acctx)">współtwórcy OpenStreetMap</a> (ODbL), kafelki <a href="https://openfreemap.org" target="_blank" rel="noopener" style="color:var(--acctx)">OpenFreeMap</a>, dane <a href="https://openmaptiles.org" target="_blank" rel="noopener" style="color:var(--acctx)">OpenMapTiles</a>, ukształtowanie terenu: Mapzen / AWS Terrain Tiles.</div>`;
  {
    const sm = $("semore");
    if (sm)
      sm.onclick = () => {
        RKOPEN.seall = !RKOPEN.seall;
        renderStats();
      };
  }
  document.querySelectorAll("#stats .serow").forEach(
    tr =>
      (tr.onclick = () => {
        const k = "se" + tr.dataset.s;
        RKOPEN[k] = !RKOPEN[k];
        renderStats();
      })
  );
  document.querySelectorAll("#stats .senmap").forEach(
    b =>
      (b.onclick = () => {
        const o = SE[b.dataset.s];
        if (!o) return;
        const items = routeOrder(R.filter(r => o.p[r.id]).map(r => ({ r, stays: o.p[r.id] })));
        OUTF = new Set(items.map(i => i.r.id));
        SEAROUTE = { set: OUTF, items };
        show("mapa");
        try {
          renderAll();
        } catch (e) {}
        setTimeout(() => rtFit(items), 150);
        toast(
          seLab(+b.dataset.s) +
            ": " +
            items.length +
            " " +
            plur(items.length, "ośrodek", "ośrodki", "ośrodków") +
            " w kolejności wizyt (Pokaż wszystko = reset)"
        );
      })
  );
  document.querySelectorAll("#stats .senimg").forEach(
    b =>
      (b.onclick = () => {
        const o = periodOptions().find(x => x.v === "s" + b.dataset.s);
        if (o) openShare("period", o);
      })
  );
  {
    const kd = $("rkkind");
    if (kd)
      kd.onclick = e => {
        const b = e.target.closest("button");
        if (!b) return;
        comKind[pick] = b.dataset.k;
        renderStats();
      };
  }
  $("rkpick").onchange = e => {
    statRank[com ? ck : MODE] = e.target.value;
    renderStats();
  };
  {
    const pm = $("pgmore");
    if (pm)
      pm.onclick = () => {
        RKOPEN["pgc" + MODE] = !RKOPEN["pgc" + MODE];
        renderStats();
      };
  }
  {
    const mb = $("rkmore");
    if (mb)
      mb.onclick = () => {
        RKOPEN[mb.dataset.k] = !RKOPEN[mb.dataset.k];
        renderStats();
      };
  }
  {
    const sc = $("rkscope");
    if (sc)
      sc.onclick = e => {
        const b = e.target.closest("button");
        if (!b) return;
        statScope = b.dataset.s;
        try {
          localStorage.setItem("sht_rks", statScope);
        } catch (x) {}
        renderStats();
      };
  }
}

/* ogólne zgłoszenie błędu lub pomysłu (trafia do tabeli suggestions, jak inne zgłoszenia) */
function openBugReport() {
  const can = SBC && store && store.sb && store.uid;
  ovBox().innerHTML = `<div class="card" style="width:min(440px,94vw)"><h3>Zgłoś błąd lub pomysł</h3>
    <div class="sub">Napisz, co nie działa albo co byś zmienił. Wersja aplikacji i telefon dołączą się same.</div>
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
