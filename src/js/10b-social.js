/* === znajomi, powiadomienia, skrzynka (SOC, Supabase RPC) === */
/* logowanie: osobny pełny ekran, nocna scena trybu (zima domyślnie, latem letnia); te same id pól co dawniej, obsługa w bindAccount */
function loginCard() {
  const w = MODE === "w";
  return `<div class="card fcard lgn${w ? "" : " su"}"><div class="lgs" style="background-color:${NIEBO[MODE].n.sky[0]}">${okSvg(w ? "alpy" : "tatry", { m: MODE, p: "n", W: 352, H: 220, seed: 7 })}</div><button type="button" class="ovx lgx" aria-label="Zamknij">✕</button><div class="lgm"><svg viewBox="0 0 34 11" aria-hidden="true"><path d="M0 11 8 4.6l3.4 2.200L18 0l5.600 5.600 2.600-1.800L34 11z"/></svg>Mountained</div>
    <div class="lgf"><h3 id="lgh">Zaloguj się</h3>
      <input id="lnick" class="lin" autocapitalize="none" autocomplete="username" maxlength="20" placeholder="nick, np. bartek_ski" style="display:none">
      <input id="lemail" class="lin" type="text" inputmode="email" autocapitalize="none" autocorrect="off" spellcheck="false" autocomplete="username" placeholder="e-mail lub nick">
      <input id="lpass" class="lin" type="password" autocomplete="current-password" placeholder="hasło (min. 6 znaków)">
      <div><button class="btn pri lbtn" id="lin">Zaloguj się</button><button class="btn pri lbtn" id="lup" style="display:none">Załóż konto</button></div>
      <div class="small" id="lmsg" role="status"></div>
      <div class="lgl"><button type="button" id="lsw">Nie masz konta? Załóż konto</button><button type="button" id="lsend">Nie pamiętam hasła</button></div>
      <div class="small" id="ltos" style="display:none">Zakładając konto akceptujesz <a href="prawne/#regulamin" target="_blank" rel="noopener">Regulamin</a> i <a href="prawne/#prywatnosc" target="_blank" rel="noopener">Politykę prywatności</a>.</div></div></div>`;
}
function accountCard() {
  if (!SBC || !window.supabase) return "";
  const on = store.mode === "sb" || !!store.authed;
  return (
    `<div class="card acard"><button type="button" class="ovx" aria-label="Zamknij">✕</button>` +
    (on
      ? `${(() => {
          const nm = (store.prof && store.prof.username) || store.name || "konto";
          return `<div class="prow"><span class="pav">${esc(String(nm).charAt(0))}</span><div><b>${esc(store.prof && store.prof.username ? "@" + nm : nm)}</b></div>${langBar()}</div>`;
        })()}${(() => {
          const p = store.prof || {};
          const link = p.username && p.is_public !== false ? location.origin + location.pathname + "#u/" + p.username + "/" + MODE : "";
          return `<div id="accbox"><div class="sh">Konto i prywatność</div><div class="sbox"><div class="fld"><label>NAZWA UŻYTKOWNIKA (żeby inni Cię znaleźli)</label><div style="display:flex;gap:8px"><input id="uname" class="lin" value="${esc(p.username || "")}" placeholder="np. bartek_ski" autocapitalize="none" style="flex:1;min-width:0"><button class="btn pri" id="usave">Zapisz</button></div></div><button type="button" class="swrow" id="upriv" role="switch" aria-checked="${p.is_public === false}"><span><b>Konto prywatne</b><span class="small" id="uprivd">${p.is_public === false ? "Obserwować Cię można tylko po Twojej akceptacji, a mapę widzą tylko zaakceptowani obserwujący." : "Każdy może Cię obserwować i zobaczyć Twoją mapę."}</span></span><i></i></button><div class="small" style="margin:6px 0">Twoje notatki i gwiazdki pokazują się jako opinie na kartach miejsc i pomagają innym.</div><div class="small" id="umsg" style="min-height:16px"></div>${link ? `<div class="ulink"><span class="small">Twój link: ${esc(link)}</span><button class="btn sm" id="ucopy">${navigator.share ? "Udostępnij" : "Kopiuj"}</button></div>` : ""}</div></div>`;
        })()}`
      : `${langBar()}<button type="button" class="aci ac lgrow" id="lgopen">${IC.user}<span>Zaloguj się</span></button>`) +
    `</div>`
  );
}
function updateAcct() {
  const b = $("acct");
  if (!b) return;
  if (!SBC || !window.supabase) {
    b.style.display = "";
    b.innerHTML = GEAR;
    return;
  }
  b.style.display = "";
  const on = store.mode === "sb" || !!store.authed;
  b.innerHTML = GEAR;
  b.title = on ? "Profil i ustawienia: " + (store.prof && store.prof.username ? "@" + store.prof.username : store.name || "konto") : "Zaloguj się i ustawienia";
  b.setAttribute("aria-label", b.title);
  b.classList.toggle("on", on);
  updateBell();
  if (show._t === "znajomi") renderFriends();
  {
    const rb = $("rfsh");
    if (rb) rb.style.display = store.mode === "sb" ? "" : "none";
  }
}
/* znajomi, zaproszenia, powiadomienia */
const SOC = {
  followers: [],
  friends: [],
  inReq: [],
  outReq: [],
  sug: [] /* „Możesz znać” (RPC suggest_friends, social17.sql) */,
  inInv: [],
  outInv: [],
  notes: [],
  seen: false,
  ov: "",
  sig: "",
  fsig: "",
  tk: 0,
  tick: 0,
  live: false,
  softT: 0,
  err: "",
  newIds: new Set(),
  newFol: new Set(),
  rt: null
}; /* newFol = nicki, które Cię niedawno zaczęły obserwować (do sekcji „Nowe” w Obserwowanych, czyszczone po zamknięciu ekranu) */
const ago = d => {
  const x = (Date.now() - new Date(d).getTime()) / 1000;
  return x < 60
    ? "teraz"
    : x < 3600
      ? Math.floor(x / 60) + " min temu"
      : x < 86400
        ? Math.floor(x / 3600) + " godz. temu"
        : Math.floor(x / 86400) + " dn. temu";
};
const socOn = () => !!(SBC && window.supabase && store.sb && store.authed && store.mode === "sb" && !RO);
const SOCERR = {
  "user not found": "Nie ma takiego użytkownika.",
  "set username first": "Najpierw ustaw nazwę użytkownika w koncie.",
  "that is you": "To Ty.",
  "already member": "Ta osoba już jest w wyjeździe.",
  "only owner invites": "Zapraszać może tylko właściciel wyjazdu.",
  "no such request": "To zaproszenie już nie jest aktualne.",
  "no such invite": "To zaproszenie już nie jest aktualne."
};
async function socAct(rpc, args) {
  try {
    const r = await store.sb.rpc(rpc, args);
    if (r.error) throw r.error;
    return r.data == null ? true : r.data;
  } catch (e) {
    const m = String((e && e.message) || e);
    toast(SOCERR[m] || "Nie udało się: " + m.slice(0, 70));
    return null;
  }
}
async function sendFriendReq(u) {
  const r = await socAct("send_friend_request", { uname: u });
  if (r) {
    toast(r === "following" ? "Obserwujesz @" + u + " ✓" : r === "already" ? "Już obserwujesz @" + u : "Wysłano prośbę do @" + u + ". Czeka na akceptację.");
    await socLoad();
  }
  return r;
}
const socNew = () => {
  const f = new Set(SOC.followers);
  return { req: SOC.inReq, fol: [...SOC.newFol].filter(u => f.has(u)) };
};
/* przy Znajomych nie ma liczby: prośby i nowi obserwujący są w dzwonku */
function updFbdg() {
  const g = $("fbdg");
  if (g) g.style.display = "none";
}
function rokTemu() {
  /* rocznica dnia na nartach: tylko dni z datą (z importu), nic nie zgadujemy */
  if (RO) return null;
  const d = new Date(),
    p = n => String(n).padStart(2, "0"),
    t = `${d.getFullYear() - 1}-${p(d.getMonth() + 1)}-${p(d.getDate())}`,
    names = new Set();
  let km = 0;
  Object.entries(wVisits).forEach(([id, v]) => {
    if (!v || v.s !== "v" || !byId[id]) return;
    (v.stays || []).forEach(s =>
      (s.dl || []).forEach(x => {
        if (x.t !== t) return;
        names.add(byId[id].n);
        km += +x.km || 0;
      })
    );
  });
  if (!names.size) return null;
  const today = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  return { t, today, names: [...names].join(", "), km: Math.round(km * 10) / 10 };
}
const rokNew = r => !!r && localStorage.getItem("skibeen.rok") !== r.today;
/* mój bilans w wyjeździe (dodatni = dostaję), w walucie wyjazdu; wydatek bez kursu się nie liczy */
function tripMyBal(t, me) {
  const ppl = tripPeople(t);
  let bal = 0;
  (t.costs || []).forEach(c => {
    const a = convC(t, c) || 0;
    if (c.by === me) bal += a;
    if (c.sh) {
      const ks = Object.keys(c.sh).filter(p => ppl.includes(p)),
        sm = ks.reduce((q, p) => q + c.sh[p], 0) || 1;
      if (ks.includes(me)) bal -= (a * c.sh[me]) / sm;
    } else {
      const sp = (c.sp && c.sp.length ? c.sp : ppl).filter(p => ppl.includes(p));
      if (sp.includes(me)) bal -= a / sp.length;
    }
  });
  (t.settle || []).forEach(z => {
    if (z.from === me) bal += z.a;
    if (z.to === me) bal -= z.a;
  });
  return bal;
}
/* co czeka w wspólnych wyjazdach: propozycje bez Twojego głosu (przed końcem) i nierozliczone koszty (po powrocie) */
function tripWaits() {
  const me = meName(),
    out = [];
  if (!me || RO) return out;
  allTrips().forEach(t => {
    if (!t.shared || t.demo) return;
    if (tripEnded(t) || tripClosed(t)) {
      const a = tripMyBal(t, me);
      if (Math.abs(a) >= 0.01) out.push({ t, a });
    } else {
      const n = (t.items || []).filter(i => !i.day && !(i.v || {})[me]).length;
      if (n) out.push({ t, n });
    }
  });
  return out;
}
/* liczba na ikonie aplikacji = liczba pozycji „Czeka na Ciebie”; bez pytania o zgodę (gdzie jej brak, nic się nie dzieje) */
function appBadge() {
  if (!navigator.setAppBadge) return;
  try {
    const n = store.authed && !RO ? SOC.inReq.length + SOC.inInv.length + tripWaits().length : 0;
    (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {});
  } catch (e) {}
}
function updateBell() {
  try {
    updFbdg();
  } catch (e) {}
  appBadge();
  const b = $("bell");
  if (!b) return;
  const on = !!(SBC && window.supabase && store && store.authed && !RO);
  b.style.display = on ? "" : "none";
  const n =
      SOC.inReq.length +
      SOC.inInv.length +
      SOC.notes.filter(x => !x.read && x.kind !== "friend_req" && x.kind !== "trip_inv").length +
      (rokNew(rokTemu()) ? 1 : 0),
    g = $("bdg");
  if (g) {
    g.style.display = n ? "flex" : "none";
    g.textContent = n > 9 ? "9+" : String(n);
  }
  b.title = n ? "Powiadomienia (" + n + ")" : "Powiadomienia";
}
async function socLoad() {
  if (!socOn()) {
    updateBell();
    return;
  }
  const tk = ++SOC.tk;
  try {
    const me = String((store.prof && store.prof.username) || "").toLowerCase(),
      sb = store.sb;
    const [a, b, c0, c1, sg] = await Promise.all([
      sb.from("friend_requests").select("*"),
      sb.from("trip_invites").select("*").eq("status", "pending"),
      sb.from("notifications").select("*").eq("read", false).order("created_at", { ascending: false }),
      sb.from("notifications").select("*").eq("read", true).order("created_at", { ascending: false }).limit(25),
      sb.rpc("suggest_friends")
    ]);
    if (tk !== SOC.tk) return;
    const er = a.error || b.error || c0.error || c1.error,
      c = { data: [...(c0.data || []), ...(c1.data || [])] };
    if (er) {
      SOC.err = String(er.message || er.code || "błąd");
      updateBell();
      return;
    }
    SOC.err = "";
    SOC.sug = (!sg.error && sg.data) || []; /* bez social17.sql sekcja się nie pokazuje */
    const fr = a.data || [],
      iv = b.data || [],
      low = x => String(x || "").toLowerCase();
    SOC.friends = fr
      .filter(r => r.status === "accepted" && low(r.from_name) === me)
      .map(r => low(r.to_name))
      .sort();
    SOC.followers = fr
      .filter(r => r.status === "accepted" && low(r.to_name) === me)
      .map(r => low(r.from_name))
      .sort();
    SOC.inReq = fr.filter(r => r.status === "pending" && low(r.to_name) === me);
    SOC.outReq = fr.filter(r => r.status === "pending" && low(r.from_name) === me);
    SOC.inInv = iv.filter(r => low(r.to_name) === me);
    SOC.outInv = iv.filter(r => low(r.from_name) === me);
    const key = n => n.id + "|" + n.created_at,
      known = new Set(SOC.notes.map(key));
    SOC.notes = c.data;
    SOC.notes.forEach(n => {
      if (n.kind === "follow" && n.ref && !n.read) SOC.newFol.add(String(n.ref).toLowerCase());
    });
    const fresh = SOC.seen ? SOC.notes.filter(n => !n.read && !known.has(key(n))) : [];
    SOC.seen = true;
    if (fresh.length) {
      toast(fresh[0].text + (fresh.length > 1 ? "  (+" + (fresh.length - 1) + ")" : ""));
      fresh.forEach(n => SOC.newIds.add(n.id));
      if (fresh.some(n => /^trip_/.test(n.kind) && n.kind !== "trip_inv")) loadShared(true);
    }
    if (!SOC.migrated && (store.friends || []).length) {
      SOC.migrated = true;
      const old = (store.friends || []).map(x => String(x).toLowerCase()).filter(x => x && x !== me && !SOC.friends.includes(x));
      setFriends([]);
      for (const u of old) {
        try {
          await store.sb.rpc("send_friend_request", { uname: u });
        } catch (e) {}
      }
      socLoad();
      return;
    }
    if (SOC.friends.join(",") !== SOC.fsig) {
      SOC.fsig = SOC.friends.join(",");
      loadFriendsData();
    }
    updateBell();
    const sig = JSON.stringify([
      SOC.friends,
      SOC.inReq.map(r => r.id),
      SOC.outReq.map(r => r.id),
      SOC.inInv.map(r => r.id),
      SOC.outInv.map(r => r.id),
      SOC.notes.map(key),
      SOC.sug.map(x => x.username)
    ]);
    if (sig !== SOC.sig) {
      SOC.sig = sig;
      redrawSoc();
    }
  } catch (e) {
    if (tk === SOC.tk) {
      SOC.err = String((e && e.message) || e);
      updateBell();
    }
  }
}
function redrawSoc() {
  if (show._t === "znajomi") {
    const ae = document.activeElement;
    if (!(ae && ae.id === "fsq")) {
      const q = ($("fsq") && $("fsq").value) || "";
      renderFriends();
      if (q && $("fsq")) {
        $("fsq").value = q;
        $("fsgo").click();
      }
    }
  }
  const ov = $("acctov");
  if (!ov || ov.style.display === "none") return;
  if (SOC.ov === "inbox") {
    inboxDraw(ov);
  } else if (SOC.ov === "share") {
    const m = $("tmm");
    if (m && !SOC.shareRedraw) return;
    if (SOC.shareRedraw) SOC.shareRedraw();
  }
}
function socStart() {
  socLoad();
  if (SOC.iv) return;
  SOC.iv = setInterval(() => {
    if (!document.hidden && (!SOC.live || ++SOC.tick % 40 === 0)) socLoad();
  }, 15000);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") catchUp();
  });
  window.addEventListener("focus", () => catchUp());
  window.addEventListener("online", () => catchUp(true));
}
/* nadrobienie po powrocie do aplikacji, odzyskaniu internetu lub połączenia na żywo; max raz na 5 s */
let cuT = 0,
  cuQ = 0;
function catchUp(late) {
  if (document.hidden || !socOn()) return;
  const wait = cuT + 5000 - Date.now();
  if (wait > 0) {
    /* powrót odpala dwa zdarzenia naraz – drugie pomijamy; po zerwaniu połączenia dociągamy po chwili */
    if (late) {
      clearTimeout(cuQ);
      cuQ = setTimeout(() => catchUp(true), wait);
    }
    return;
  }
  cuT = Date.now();
  socLoad();
  const v = $("v-wyjazdy");
  if (v && v.classList.contains("on")) loadShared(false);
  if (OUT.cur && OUT.open === OUT.cur.id && SOC.ov === "outing") outRefresh(OUT.cur, false);
}
function socRealtime() {
  try {
    if (SOC.rt || !store.sb || !store.sb.channel) return;
    const db = (fn, ms) => {
      let t = 0;
      return () => {
        clearTimeout(t);
        t = setTimeout(fn, ms || 500);
      };
    };
    const onTrips = db(() => {
      if (!document.hidden) loadShared(false);
    }, 600);
    const onSoc = db(() => socLoad(), 400);
    const onOut = db(() => {
      if (document.hidden || !outSeen()) {
        OUT.stale = true;
        return;
      }
      loadOutings();
      if (OUT.cur && OUT.open === OUT.cur.id) outRefresh(OUT.cur, false);
    }, 500);
    const onMsg = db(() => {
      if (!document.hidden && OUT.cur && OUT.open === OUT.cur.id && SOC.ov === "outing") outRefresh(OUT.cur, false);
    }, 250);
    const tb = t => ({ event: "*", schema: "public", table: t });
    SOC.rt = store.sb
      .channel("live-" + store.uid)
      .on("postgres_changes", Object.assign(tb("notifications"), { filter: "user_id=eq." + store.uid }), onSoc)
      .on("postgres_changes", tb("friend_requests"), onSoc)
      .on("postgres_changes", tb("trip_invites"), onSoc)
      .on("postgres_changes", tb("shared_trips"), onTrips)
      .on("postgres_changes", tb("outings"), onOut)
      .on("postgres_changes", tb("outing_members"), onOut)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "outing_messages" }, onMsg)
      .subscribe(st => {
        const was = SOC.live;
        SOC.live = st === "SUBSCRIBED";
        if (SOC.live !== was && (was || SOC.dropped)) {
          SOC.dropped = true;
          catchUp(true);
        }
      });
  } catch (e) {}
}
/* wolne odświeżanie rzeczy bez realtime (oceny, dane znajomych) po powrocie do aplikacji; max raz na minutę */
function liveSoft() {
  const now = Date.now();
  if (document.hidden || now - (SOC.softT || 0) < 60000 || !socOn()) return;
  SOC.softT = now;
  try {
    loadRatings(true);
  } catch (e) {}
  try {
    if (SOC.friends.length || (store.friends || []).length) loadFriendsData();
  } catch (e) {}
  try {
    if (OUT.stale && outSeen()) {
      OUT.stale = false;
      loadOutings();
    }
  } catch (e) {}
}
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") liveSoft();
});
window.addEventListener("focus", liveSoft);
function groupNotes(L) {
  const G = [],
    idx = {},
    LB = { trip_comment: "komentarze", trip_item: "plan", trip_cost: "wydatki", trip_shop: "lista zakupów", trip_edit: "inne" };
  L.forEach(n => {
    if (!LB[n.kind]) {
      G.push(n);
      return;
    }
    const k = n.ref + "|" + (n.read ? 1 : 0);
    let g = idx[k];
    if (!g) {
      g = idx[k] = {
        id: n.id,
        ids: [],
        kind: n.kind,
        ref: n.ref,
        read: n.read,
        created_at: n.created_at,
        who: [],
        what: [],
        nm: ((n.text || "").match(/„(.*)”/) || [])[1] || "Wyjazd",
        cnt: 0
      };
      G.push(g);
    }
    g.ids.push(n.id);
    g.cnt++;
    (g.list = g.list || []).push(n);
    const u = ((n.text || "").match(/^@(\S+)/) || [])[1];
    if (u && !g.who.includes(u)) g.who.push(u);
    {
      const mx = n.kind === "trip_edit" && /”: (.+)$/.exec(n.text || "");
      (mx ? mx[1].split(", ") : [LB[n.kind]]).forEach(w => {
        if (!g.what.includes(w)) g.what.push(w);
      });
    }
    if (n.created_at > g.created_at) g.created_at = n.created_at;
  });
  G.forEach(g => {
    if (g.ids) {
      const w = g.what.filter(x => x !== "inne");
      g.text = (g.who.length === 1 ? "@" + g.who[0] + " · " : "") + "zmiany w „" + g.nm + "”: " + (w.length ? w : g.what).join(", ");
      g.kind = "trip_edit";
      if (g.list.length > 1) g.list.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    }
  });
  return G.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
}
function followBack(n) {
  if (n.kind !== "follow" || !n.ref) return "";
  const u = String(n.ref).toLowerCase(),
    fl = new Set([...(store.friends || []), ...SOC.friends].map(x => String(x).toLowerCase()));
  if (fl.has(u)) return `<span class="small" style="flex:none;color:var(--ok)">obserwujesz ✓</span>`;
  if ((SOC.outReq || []).some(r => String(r.to_name).toLowerCase() === u && r.status !== "accepted"))
    return `<span class="small" style="flex:none">prośba wysłana</span>`;
  return `<button class="btn sm pri fbk" data-u="${esc(u)}" style="flex:none">Zaobserwuj też</button>`;
}
/* znaczek rodzaju przy kółku osoby */
const NIC = {
  follow: "user",
  friend_req: "user",
  friend_ok: "check",
  trip_ok: "check",
  trip_inv: "cal",
  trip_comment: "chat",
  trip_cost: "wallet",
  trip_item: "pin",
  trip_edit: "cal",
  trip_shop: "cart",
  outing_req: "users",
  outing_ok: "check",
  outing_join: "users",
  rok: "cal"
};
/* kółko: osoba z treści („@ania …”), a bez niej właściciel konta */
function nIcon(k, who) {
  const u = who || (store.prof && store.prof.username) || "?";
  return `<span class="nav2">${fAv(u)}<i>${IC[NIC[k]] || IC.note}</i></span>`;
}
const nWho = n => (n.who && n.who[0]) || ((n.text || "").match(/@([\w.\-]+)/) || [])[1] || "";
function nFmt(t) {
  return esc(t || "")
    .replace(/@([\w.\-]+)/g, '<b class="nick" data-u="$1">@$1</b>')
    .replace(/„([^”]*)”/g, '<b class="ntr">„$1”</b>');
}
const NCAT = {
  z: ["Znajomi", k => k === "follow" || k === "friend_ok" || k === "friend_req"],
  w: ["Wyjazdy", k => /^trip_/.test(k)],
  o: ["Wyjścia", k => /^outing_/.test(k)]
};
/* powiadomienia: zwykła strona; najpierw to, na co trzeba odpowiedzieć, potem dziś i wcześniej */
function inboxCard() {
  const cat = SOC.cat && NCAT[SOC.cat] ? SOC.cat : "",
    inCat = k => !cat || NCAT[cat][1](k),
    ask = (k, who, txt, id, a, b, la) =>
      `<div class="nrow nact nw" data-k="${k}">${nIcon(k, who)}<div class="nbd"><div class="ntx"><b class="nick" data-u="${esc(who)}">@${esc(who)}</b> ${txt}</div><div class="nbt"><button class="btn sm pri ${a}" data-id="${esc(id)}">${la}</button><button class="btn sm ${b}" data-id="${esc(id)}">Odrzuć</button></div></div></div>`,
    acts = [
      ...(inCat("friend_req") ? SOC.inReq : []).map(r => ask("friend_req", r.from_name, "prosi o możliwość obserwowania Cię", r.id, "fra", "frd", "Akceptuj")),
      ...(inCat("trip_inv") ? SOC.inInv : []).map(r =>
        ask("trip_inv", r.from_name, `zaprasza Cię do wyjazdu <b class="ntr">„${esc(r.trip_name || "Wyjazd")}”</b>`, r.id, "tia", "tid", "Dołącz")
      ),
      ...(inCat("trip_edit") ? tripWaits() : []).map(
        w =>
          `<div class="nrow go nw" data-k="${w.n ? "trip_item" : "trip_cost"}" data-r="${esc(w.t.id)}"${w.n ? "" : ' data-tab="k"'}>${nIcon(w.n ? "trip_item" : "trip_cost", "")}<div class="nbd"><div class="ntx">${
            w.n
              ? `${tr("Propozycje bez Twojego głosu")}: ${w.n}`
              : `${tr(w.a > 0 ? "Do rozliczenia, dostajesz" : "Do rozliczenia, oddajesz")} ${money(Math.abs(w.a), baseC(w.t))}`
          }</div><div class="tm"><b class="ntr">${esc(w.t.name || tr("Wyjazd"))}</b></div></div></div>`
      )
    ],
    notes = groupNotes(SOC.notes.filter(n => n.kind !== "friend_req" && n.kind !== "trip_inv" && inCat(n.kind))),
    rok = cat ? null : rokTemu(),
    rokRow = rok
      ? `<div class="nrow${SOC.rokNew ? " nw" : ""}" id="nrok">${nIcon("rok", "")}<div class="nbd"><div class="ntx">${tr("Rok temu")}: <b class="ntr">${esc(rok.names)}</b>${rok.km ? " · " + rok.km.toLocaleString(LANG) + " km" : ""}</div><div class="tm">${rok.t.split("-").reverse().join(".")}</div></div></div>`
      : "",
    isNew = n => SOC.newIds.has(n.id) || (n.ids || []).some(i => SOC.newIds.has(i)),
    many = n => n.list && n.list.length > 1,
    row = n =>
      `<div class="nrow go${isNew(n) ? " nw" : ""}" data-k="${esc(n.kind)}" data-r="${esc(n.ref || "")}"${many(n) ? ` data-g="${esc(n.id)}"` : ""}>${nIcon(n.kind, nWho(n))}<div class="nbd"><div class="ntx">${nFmt(n.text)}</div><div class="tm">${esc(ago(n.created_at))}${many(n) ? " · " + n.list.length + " " + tr(plur(n.list.length, "zmiana", "zmiany", "zmian")) + " ▾" : ""}</div>${many(n) && SOC.ex === n.id ? `<div class="nsubl">${n.list.map(x => `<div>${nFmt(x.text)}<i>${esc(ago(x.created_at))}</i></div>`).join("")}<button type="button" class="btn sm pri ngo">Otwórz wyjazd</button></div>` : ""}${followBack(n)}</div></div>`,
    day = new Date().toDateString(),
    today = notes.filter(n => new Date(n.created_at).toDateString() === day),
    prev = notes.filter(n => !today.includes(n)),
    all = SOC.nall || prev.length < 16,
    sec = (t, x) => (x ? `<h4 class="nh4">${tr(t)}</h4><div class="nsec">${x}</div>` : "");
  return `<div class="card fcard npg ok-str"><div class="fhd"><button type="button" class="fback" id="lclose" aria-label="${tr("Wróć")}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><h3>Powiadomienia</h3><select class="sel" id="nflt" aria-label="Filtr">${[["", "Wszystkie"], ...Object.keys(NCAT).map(k => [k, NCAT[k][0]])].map(([k, l]) => `<option value="${k}"${k === cat ? " selected" : ""}>${l}</option>`).join("")}</select></div><div class="fbody">
    ${SOC.err ? `<div class="small">Powiadomienia nie działają: ${esc(SOC.err.slice(0, 90))}. Uruchom w Supabase plik social.sql.</div>` : ""}
    ${sec("Czeka na Ciebie", acts.join(""))}${sec("Dziś", rokRow + today.map(row).join(""))}${sec("Wcześniej", (all ? prev : prev.slice(0, 12)).map(row).join("") + (all ? "" : `<button type="button" class="nmore">${tr("Pokaż wszystkie")} (${prev.length})</button>`))}
    ${acts.length || notes.length || rok ? "" : fEmpty("note", tr("Na razie cicho"))}</div></div>`;
}
/* przerysowanie bez utraty przewinięcia */
function inboxDraw(ov) {
  const st = (ov.querySelector(".fbody") || {}).scrollTop || 0;
  ov.innerHTML = inboxCard();
  ov.classList.add("full");
  bindInbox();
  ov.querySelector(".fbody").scrollTop = st;
}
function bindInbox() {
  const cl = $("lclose");
  if (cl) cl.onclick = closeAccount;
  const again = () => $("acctov") && inboxDraw($("acctov"));
  const mo = document.querySelector("#acctov .nmore");
  if (mo)
    mo.onclick = () => {
      SOC.nall = true;
      again();
    };
  $("nflt").onchange = e => {
    SOC.cat = e.target.value;
    again();
  };
  document.querySelectorAll("#acctov .fra,#acctov .frd").forEach(
    b =>
      (b.onclick = async () => {
        b.disabled = true;
        const acc = b.classList.contains("fra");
        if (await socAct("respond_friend_request", { rid: b.dataset.id, acc })) toast(acc ? "Zaakceptowano ✓" : "Odrzucono");
        await socLoad();
      })
  );
  document.querySelectorAll("#acctov .tia,#acctov .tid").forEach(
    b =>
      (b.onclick = async () => {
        b.disabled = true;
        const acc = b.classList.contains("tia");
        if (await socAct("respond_trip_invite", { iid: b.dataset.id, acc })) {
          toast(acc ? "Dołączono do wyjazdu ✓" : "Odrzucono");
          if (acc) await loadShared(true);
        }
        await socLoad();
      })
  );
  document.querySelectorAll("#acctov .fbk").forEach(
    b =>
      (b.onclick = async e => {
        e.stopPropagation();
        b.disabled = true;
        b.textContent = "…";
        await sendFriendReq(b.dataset.u);
        if (SOC.ov === "inbox") {
          again();
        }
      })
  );
  document.querySelectorAll("#acctov .nrow").forEach(
    r =>
      (r.onclick = e => {
        const k = r.dataset.k,
          id = r.dataset.r;
        if (r.dataset.g && !e.target.closest(".ngo")) {
          SOC.ex = SOC.ex === r.dataset.g ? null : r.dataset.g;
          again();
          return;
        }
        if (/^trip_/.test(k)) {
          const tj = SHT.find(x => x.id === id);
          closeAccount();
          setTimeout(() => {
            if (tj) {
              if (MODE !== (tj.mode || "s")) setMode(tj.mode || "s");
              tripOpen = id;
              tripTab = r.dataset.tab || "p";
            }
            show("wyjazdy");
            renderTrips();
          }, 0);
        } else if (k === "friend_ok" || k === "follow") {
          if (k === "follow" && id) SOC.newFol.add(String(id).toLowerCase());
          openFriends();
        } else if (/^outing_/.test(k)) {
          closeAccount();
          show("wyjscia");
        }
      })
  );
}
async function openInbox() {
  if (!socOn()) return;
  SETBK = null;
  SOC.ov = "inbox";
  SOC.ex = null;
  SOC.nall = false;
  SOC.newIds = new Set(SOC.notes.filter(n => !n.read).map(n => n.id));
  const rok = rokTemu();
  SOC.rokNew = rokNew(rok);
  if (SOC.rokNew) localStorage.setItem("skibeen.rok", rok.today);
  const ov = ovBox();
  ov.innerHTML = "";
  inboxDraw(ov);
  if (SOC.rokNew) updateBell();
  const ids = SOC.notes.filter(n => !n.read).map(n => n.id);
  if (ids.length) {
    SOC.notes.forEach(n => {
      n.read = true;
    });
    updateBell();
    try {
      await store.sb.from("notifications").update({ read: true }).in("id", ids);
    } catch (e) {}
  }
  socLoad();
}
const fAv = u =>
  `<span class="nic na fav">${esc(
    String(u || "?")
      .charAt(0)
      .toUpperCase()
  )}</span>`;
const fRow = (u, btns, sub, go) =>
  `<div class="frow frc${go ? " go" : ""}"${go ? ` data-go="${esc(u)}"` : ""}>${fAv(u)}<div class="nbd"><div class="fnm">@${esc(u)}</div>${sub ? `<div class="tm">${sub}</div>` : ""}</div><span class="fbt">${btns}</span></div>`;
const FX = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
const fEmpty = (ic, t) => `<div class="fempty">${IC[ic] || ""}<div>${t}</div></div>`;
/* „Możesz znać”: powód i przycisk; obserwowani i zaproszeni znikają od razu, bez czekania na serwer */
function sugHtml() {
  const taken = [...SOC.friends, ...SOC.outReq.map(r => pLow(r.to_name))];
  const L = SOC.sug.filter(x => !taken.includes(pLow(x.username)));
  if (!store.authed || !L.length) return "";
  const why = x => {
    if (x.trip) return tr("Wspólny wyjazd");
    if (x.outing) return tr("Wspólne wyjście");
    const n = x.via.length;
    return tr("Obserwują") + ": @" + esc(x.via[0]) + (n > 1 ? " +" + (n - 1) : "");
  };
  return `<div class="sech">Możesz znać</div><div class="nlist">${L.map(x => fRow(pLow(x.username), `<button class="btn sm pri fiv2" data-u="${esc(pLow(x.username))}">${x.is_public === false ? "Poproś" : "Obserwuj"}</button>`, why(x), x.is_public !== false)).join("")}</div>`;
}
function friendsCard() {
  if (!(SBC && window.supabase && store.sb)) return fEmpty("users", "Brak połączenia");
  if (!store.authed && !authPending) return `<button type="button" class="pladd e" id="flog">${IC.users}<span>Zaloguj się</span></button>`;
  const F = SOC.friends,
    tab = SOC.ftab === "ers" || SOC.ftab === "find" ? SOC.ftab : "ing",
    nw = socNew();
  /* zaproszenie = jeden niski wiersz; kilka = „3 nowe zaproszenia”, rozwijane */
  const inv = r =>
    `<div class="frow frc finv">${fAv(r.from_name)}<div class="nbd"><b>@${esc(r.from_name)}</b> <span>${tr("chce Cię obserwować")}</span></div><span class="fbt"><button class="btn sm pri fra" data-id="${esc(r.id)}" aria-label="${esc(tr("Akceptuj"))}">${IC.check}</button><button class="btn sm frd" data-id="${esc(r.id)}" aria-label="${esc(tr("Odrzuć"))}">${FX}</button></span></div>`;
  const nq = nw.req.length,
    invs = !nq
      ? ""
      : nq === 1
        ? `<div class="finvl">${inv(nw.req[0])}</div>`
        : `<div class="finvl"><button type="button" class="finvs" id="finvs" aria-expanded="${!!SOC.invOpen}"><span>${nq} ${tr(plur(nq, "nowe zaproszenie", "nowe zaproszenia", "nowych zaproszeń"))}</span>${IC.chev}</button>${SOC.invOpen ? nw.req.map(inv).join("") : ""}</div>`;
  const nowe = nw.fol.length
    ? `<div class="sech" style="margin-top:0">Nowe · ${nw.fol.length}</div><div class="nlist fnew fflw">${nw.fol.map(u => fRow(u, F.includes(u) ? "" : `<button class="btn sm pri fiv2" data-u="${esc(u)}">Obserwuj też</button>`, "zaczął(a) Cię obserwować", true)).join("")}</div>`
    : "";
  const me = store.authed && store.prof && store.prof.username,
    mine = me
      ? (() => {
          let nh = 0,
            np = 0;
          try {
            const d = { visits: wVisits, hvisits: sVisits };
            nh = pcCalc(d, false).hikes;
            np = pcCalc(d, true).places.length;
          } catch (e) {}
          const st = (n, l, t) =>
            `<${t ? "button" : "div"} class="fhs${t && tab === t ? " on" : ""}"${t ? ` data-t="${t}"` : ""}><div class="fhsn">${n}</div><div class="fhsl">${l}</div></${t ? "button" : "div"}>`;
          return `<div class="fhero"><div class="fhtop"><span class="nic na fav fhav go" data-go="${esc(me)}">${esc(me.charAt(0).toUpperCase())}</span><div class="fhst">${st(nh, tr(plur(nh, "cel", "cele", "celów")))}${st(np, tr(plur(np, "ośrodek", "ośrodki", "ośrodków")))}${st(F.length, "obserwujesz", "ing")}${st(SOC.followers.length, "obserwujący", "ers")}</div></div><div class="fhn">@${esc(me)}</div><div class="fhb"><button class="btn sm" id="fmine">Mój profil</button><button class="btn sm" id="fshare">Udostępnij mapę</button></div></div>`;
        })()
      : "";
  const find = `${store.authed ? "" : `<div class="small">Zaloguj się, żeby obserwować.</div>`}
    <div class="fsrch">${IC.srch}<input id="fsq" placeholder="Szukaj po nicku" autocapitalize="none" autocomplete="off" enterkeyhint="search"><button class="btn sm" id="fsgo">Szukaj</button></div>
    <div class="small fhint">Publiczne konto obserwujesz od razu, prywatne po akceptacji.</div>
    <div id="fsres" class="nlist"></div>
    ${sugHtml()}`;
  const ing = `    ${SOC.err && store.authed ? `<div class="small" style="color:var(--redt);margin-bottom:6px">Obserwowanie nie działa: ${esc(SOC.err.slice(0, 90))}. Uruchom w Supabase pliki social.sql i social2.sql.</div>` : ""}
    <div class="nlist fflw">
    ${F.length ? F.map(u => fRow(u, IC.chev, pcMini(u, true), true)).join("") : fEmpty("users", "Jeszcze nikogo. Wyszukaj kogoś po nicku powyżej.")}</div>
    ${SOC.outReq.length ? `<div class="sech">Wysłane prośby</div><div class="nlist">${SOC.outReq.map(r => fRow(r.to_name, `<button class="btn sm ffr" data-u="${esc(r.to_name)}">Anuluj</button>`, "czeka na akceptację")).join("")}</div>` : ""}
    ${F.length ? `<button type="button" class="btn fmap" id="fmap">${IC.map}<span>${tr("Pokaż na mapie, gdzie byli")}</span></button>` : ""}`;
  const ers = `<div class="nlist fflw">
    ${SOC.followers.length ? SOC.followers.map(u => fRow(u, `${F.map(pLow).includes(pLow(u)) ? "" : `<button class="btn sm pri fiv2" data-u="${esc(u)}">Obserwuj</button>`}<button class="btn sm bad ffl" data-u="${esc(u)}">Usuń</button>`, pcMini(u, false), true)).join("") : fEmpty("user", "Nikt Cię jeszcze nie obserwuje. Wyślij komuś link do swojej mapy.")}</div>`;
  return `${mine}${invs}${nowe}<div class="ftabs" id="ftabs"><button data-t="ing" class="${tab === "ing" ? "on" : ""}">Obserwujesz · ${F.length}</button><button data-t="ers" class="${tab === "ers" ? "on" : ""}">Obserwujący · ${SOC.followers.length}</button><button data-t="find" class="${tab === "find" ? "on" : ""}">Szukaj</button></div>
    ${tab === "ing" ? ing : tab === "ers" ? ers : find}`;
}
function bindFriends() {
  if ($("flog")) return void ($("flog").onclick = openLogin);
  if (SOC.ftab !== "find") pcMiniLoad(SOC.ftab === "ers" ? SOC.followers : SOC.friends, () => show._t === "znajomi" && SOC.ftab !== "find" && renderFriends());
  {
    const sh = $("fshare");
    if (sh) sh.onclick = () => shareLink("Moja mapa", "Zobacz moją mapę:", location.origin + location.pathname + "#u/" + store.prof.username + "/" + MODE);
  }
  document.querySelectorAll("#ftabs button, .fhero .fhs[data-t]").forEach(
    b =>
      (b.onclick = () => {
        SOC.ftab = b.dataset.t;
        renderFriends(true);
      })
  );
  document.querySelectorAll("#friends .fhav[data-go]").forEach(b => (b.onclick = () => openPerson(b.dataset.go)));
  {
    const mp = $("fmine");
    if (mp) mp.onclick = () => openPerson(store.prof.username);
  }
  document.querySelectorAll("#friends .frc[data-go]").forEach(b => (b.onclick = () => openPerson(b.dataset.go)));
  document.querySelectorAll("#friends .frc button").forEach(b => b.addEventListener("click", e => e.stopPropagation()));
  const reopen = q => {
      renderFriends();
      if (q) {
        $("fsq").value = q;
        $("fsgo").click();
      }
    },
    curq = () => ($("fsq") && $("fsq").value) || "";
  document.querySelectorAll("#friends .fiv2").forEach(
    b =>
      (b.onclick = async () => {
        b.disabled = true;
        await sendFriendReq(b.dataset.u);
        await socLoad();
        try {
          loadFriendsData();
        } catch (e) {}
        renderFriends();
      })
  );
  document.querySelectorAll("#friends .ffl").forEach(
    b =>
      (b.onclick = async () => {
        const q = curq();
        b.disabled = true;
        await socAct("remove_follower", { uname: b.dataset.u });
        await socLoad();
        reopen(q);
      })
  );
  document.querySelectorAll("#friends .ffr").forEach(
    b =>
      (b.onclick = async () => {
        const q = curq();
        b.disabled = true;
        await socAct("remove_friend", { uname: b.dataset.u });
        await socLoad();
        reopen(q);
      })
  );
  document.querySelectorAll("#friends .fra,#friends .frd").forEach(
    b =>
      (b.onclick = async () => {
        const q = curq(),
          acc = b.classList.contains("fra");
        b.disabled = true;
        if (await socAct("respond_friend_request", { rid: b.dataset.id, acc })) toast(acc ? "Zaakceptowano ✓" : "Odrzucono");
        await socLoad();
        reopen(q);
      })
  );
  const iv = $("finvs");
  if (iv)
    iv.onclick = () => {
      SOC.invOpen = !SOC.invOpen;
      renderFriends();
    };
  const fm = $("fmap");
  if (fm)
    fm.onclick = async () => {
      fm.disabled = true;
      if (!Object.keys(FRD).length)
        try {
          await loadFriendsData();
        } catch (e) {}
      fm.disabled = false;
      if (Object.keys(FRD).length) show("mapa");
      setView("f");
    };
  const fg = $("fsgo");
  if (fg) {
    const go = async () => {
      const q = ($("fsq").value || "").trim().toLowerCase().replace(/^@/, ""),
        m = $("fsres");
      if (q.length < 2) {
        m.innerHTML = `<div class="small">Wpisz co najmniej 2 znaki.</div>`;
        return;
      }
      m.innerHTML = `<div class="small">Szukam…</div>`;
      try {
        const r = await store.sb.rpc("find_users", { q });
        if (r.error) throw r.error;
        m.innerHTML = (r.data || []).length
          ? `<div class="fresh">Wyniki wyszukiwania · ${r.data.length}</div>` +
            r.data
              .map(x => {
                const u = String(x.username).toLowerCase(),
                  isF = SOC.friends.includes(u),
                  out = SOC.outReq.find(y => String(y.to_name).toLowerCase() === u);
                const act = isF
                  ? `<span class="tm">Obserwujesz</span>`
                  : out
                    ? `<button class="btn sm ffr2" data-u="${esc(u)}">Wysłano · anuluj</button>`
                    : store.authed
                      ? `<button class="btn sm pri fiv" data-u="${esc(u)}">${x.is_public === false ? "Poproś" : "Obserwuj"}</button>`
                      : "";
                return fRow(x.username, act, x.is_public === false ? "konto prywatne " + IC.lock : "", x.is_public !== false || isF);
              })
              .join("")
          : `<div class="fresh">Wyniki wyszukiwania</div><div class="small">Nikogo nie znaleziono.</div>`;
        m.querySelectorAll(".frc[data-go]").forEach(b => (b.onclick = () => openPerson(b.dataset.go)));
        m.querySelectorAll(".frc button").forEach(b => b.addEventListener("click", e => e.stopPropagation()));
        m.querySelectorAll(".fiv").forEach(
          b =>
            (b.onclick = async () => {
              b.disabled = true;
              await sendFriendReq(b.dataset.u);
              reopen(q);
            })
        );
        m.querySelectorAll(".ffr2").forEach(
          b =>
            (b.onclick = async () => {
              b.disabled = true;
              await socAct("remove_friend", { uname: b.dataset.u });
              await socLoad();
              reopen(q);
            })
        );
      } catch (e) {
        m.innerHTML = `<div class="small">${esc("Nie udało się wyszukać: " + String((e && e.message) || e).slice(0, 70))}</div>`;
      }
    };
    fg.onclick = go;
    $("fsq").onkeydown = e => {
      if (e.key === "Enter") go();
    };
  }
}
