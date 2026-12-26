/* === wyjścia: jednodniowe publiczne lobby (lista, tworzenie, dołączanie, czat; social7.sql) === */
const OUT = { list: [], loaded: false, err: "", open: null, cur: null, stale: false, tk: 0, poll: null, tk2: 0, view: "list" };
let OUTF =
  null; /* filtr mapy/listy: zbiór id miejsc (wyjścia, do których można dołączyć; też „Pokaż na mapie” przy sezonie w statystykach, 10g); null = wyłączony */
Object.assign(SOCERR, {
  "outing full": "Wyjście jest już pełne.",
  "no such outing": "To wyjście już nie istnieje.",
  "date in past": "Data jest już za nami.",
  "only owner": "Tylko organizator może to zrobić.",
  "trail required": "Wybierz konkretny szlak.",
  "not member": "Nie jesteś w tym wyjściu."
});
const outOn = () => socOn();
const isoDay = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const outDate = s => {
  const d = new Date(s + "T12:00:00");
  return d.toLocaleDateString(LOC(), { weekday: "short", day: "numeric", month: "numeric" });
};
const outPlace = id => byId[id] || null;
const outTitle = o => {
  const p = outPlace(o.place_id);
  return o.hike ? o.hike : p ? p.n : "?";
};
const outWhere = o => {
  const p = outPlace(o.place_id);
  return o.hike && p ? p.n : "";
};
const outMine = o => o.mine || o.my_status === "joined"; // moje: założone przeze mnie albo już w nim jestem
/* „sob. / 12 / cze” na tabliczce, bez dnia tygodnia w wierszu na Wyjazdach (CSS) */
const outDay = o => {
  const d = new Date(o.day + "T12:00:00"),
    f = x => d.toLocaleDateString(LOC(), x);
  return `<i>${f({ weekday: "short" })}</i><b>${d.getDate()}</b><i>${f({ month: "short" })}</i>`;
};
const outGoing = o =>
  tr(plur(o.cnt, "Idzie {a} z {b}", "Idą {a} z {b}", "Idzie {a} z {b}"))
    .toLowerCase()
    .replace("{a}", o.cnt)
    .replace("{b}", o.lim);
const outFree = o => {
  const n = Math.max(0, o.lim - o.cnt);
  return n ? tr(plur(n, "{n} wolne miejsce", "{n} wolne miejsca", "{n} wolnych miejsc")).replace("{n}", n) : tr("Komplet");
};
const outSeen = () => ["outs", "plout"].some(i => $(i) && $(i).offsetParent);
/* liczba wyjść przy zakładce „Wyjścia” */
function outCount() {
  const n = outOn() && OUT.mode === MODE ? OUT.list.length : 0;
  document.querySelectorAll('.mtabs [data-v="wyjscia"]').forEach(b => {
    const i = b.querySelector("i") || b.appendChild(document.createElement("i"));
    i.textContent = n ? " " + n : "";
  });
}
const outJoinable = o => !o.mine && !o.my_status && !(o.join_mode === "open" && o.cnt >= o.lim);

async function loadOutings() {
  if (!outOn()) {
    OUT.list = [];
    OUT.loaded = true;
    renderOutings();
    return;
  }
  const tk = ++OUT.tk,
    m = MODE;
  try {
    const r = await store.sb.rpc("list_outings", { pmode: m });
    if (r.error) throw r.error;
    if (tk !== OUT.tk) return;
    OUT.list = r.data || [];
    OUT.mode = m;
    OUT.err = "";
  } catch (e) {
    OUT.err = String((e && e.message) || e);
  }
  OUT.loaded = true;
  renderOutings();
}
/* tabliczka drogowskazu: pełna data = idę, jasna = można dołączyć; dotknięcie otwiera kartkę wyjścia */
function outCard(o) {
  const my = outMine(o),
    req = o.my_status === "requested",
    join = outJoinable(o),
    wh = outWhere(o),
    lines = my
      ? [[o.mine ? tr("Twoje") : "@" + o.owner_name, outGoing(o)].join(", "), wh]
      : ["@" + o.owner_name + (wh ? ", " + wh : ""), req ? tr("Prośba wysłana") : outFree(o)];
  return `<div class="sgp${my ? " my" : ""}"><div class="sga"><div class="sgi"><button type="button" data-a="open" data-o="${esc(o.id)}" class="sgb"><span class="sgd">${outDay(o)}</span><span class="sgt"><b>${esc(outTitle(o))}</b>${lines
    .filter(Boolean)
    .map(x => `<small>${esc(x)}</small>`)
    .join(
      ""
    )}</span></button>${join ? `<button type="button" class="btn sgj" data-a="join" data-o="${esc(o.id)}">${o.join_mode === "open" ? "Dołącz" : "Poproś"}</button>` : ""}</div></div></div>`;
}
function renderOutings() {
  const el = $("outs");
  if (!el) return;
  outCount();
  plOut();
  if (!outOn()) {
    el.innerHTML = outEmpty(true);
    $("outreg").onclick = () => {
      openLogin();
      if ($("lsw")) $("lsw").click();
    };
    $("outlog0").onclick = openLogin;
    return;
  }
  const l = OUT.mode === MODE ? OUT.list : [],
    wait = !OUT.loaded || (OUT.mode !== MODE && !OUT.err);
  el.innerHTML = `${OUT.err ? `<div class="small" style="color:var(--bad);margin-bottom:8px">Wyjścia nie działają: ${esc(OUT.err.slice(0, 90))}. Uruchom w Supabase plik social7.sql.</div>` : ""}${
    wait
      ? `<div class="small">Ładowanie…</div>`
      : l.length
        ? `<div class="sgl">${l.map(outCard).join("")}</div><div class="sgf"><button type="button" class="btn" id="outnew">${IC.plus}<span>Nowe wyjście</span></button><button type="button" class="btn" id="outmap">${IC.map}<span>Na mapie</span></button></div>`
        : outEmpty(false)
  }`;
  if ($("outnew")) $("outnew").onclick = () => outForm();
  if ($("outmap"))
    $("outmap").onclick = () => {
      OUTF = new Set(OUT.list.map(o => o.place_id));
      OUTF.out = true;
      show("mapa");
      try {
        renderAll();
      } catch (e) {}
      toast("Mapa: tylko miejsca z wyjściami");
    };
  el.querySelectorAll("[data-a]").forEach(
    b =>
      (b.onclick = () => {
        const o = OUT.list.find(x => x.id === b.dataset.o);
        if (!o) return;
        if (b.dataset.a === "join") outJoin(o);
        else if (b.dataset.a === "open") outOpen(o);
      })
  );
}
/* pusty ekran: po co są wyjścia, dwie tabliczki przykładowe (nieklikalne) i pierwszy krok */
function outEmpty(guest) {
  const W = MODE === "w",
    d = k => {
      const x = new Date();
      x.setDate(x.getDate() + ((6 - x.getDay() + 7) % 7 || 7) + k);
      return isoDay(x);
    },
    ex = (n, s, day) =>
      `<div class="sgp"><div class="sga"><div class="sgi"><span class="sgb"><span class="sgd">${outDay({ day })}</span><span class="sgt"><b>${n}</b><small>${s}</small></span></span></div></div></div>`;
  return `<div class="emx"><h2>${tr("Dołącz do kogoś na jeden dzień")}</h2><div class="sgl exm" aria-hidden="true"><i>${tr("przykład")}</i>${ex(W ? "Szczyrk" : "Rysy", tr("2 wolne miejsca"), d(0))}${ex(W ? "Livigno" : "Tarnica", tr("3 wolne miejsca"), d(1))}</div>${
    guest
      ? `<button type="button" class="btn pri" id="outreg">${tr("Załóż konto")}</button><button type="button" class="btn" id="outlog0">${tr("Mam już konto")}</button>`
      : `<button type="button" class="btn pri" id="outnew">${IC.plus}${tr("Nowe wyjście")}</button>`
  }</div>`;
}
async function outJoin(o) {
  let msg = "";
  if (o.join_mode === "approval") {
    const m = await outAsk("Prośba o dołączenie", "Możesz dopisać wiadomość do organizatora (opcjonalnie).", "Wyślij prośbę");
    if (m === null) return;
    msg = m;
  }
  const r = await socAct("join_outing", { oid: o.id, pmsg: msg });
  if (!r) return;
  toast(r === "joined" ? "Dołączono ✓" : "Prośba wysłana ✓");
  await loadOutings();
  if (r === "joined") {
    const n = OUT.list.find(x => x.id === o.id);
    if (n) outOpen(n);
  }
}
function outAsk(title, hint, okTxt) {
  return new Promise(res => {
    const ov = ovBox();
    SOC.ov = "outask";
    ov.innerHTML = `<div class="card" style="width:min(480px,94vw)"><h3>${esc(title)}</h3><div class="sub">${esc(hint)}</div><textarea id="outq" class="lin" rows="3" maxlength="200"></textarea><div style="display:flex;gap:8px;margin-top:12px"><button class="btn" id="outqn" style="flex:1">Anuluj</button><button class="btn pri" id="outqy" style="flex:1">${esc(okTxt)}</button></div></div>`;
    $("outqn").onclick = () => {
      closeAccount();
      res(null);
    };
    $("outqy").onclick = () => {
      const v = $("outq").value.trim();
      closeAccount();
      res(v);
    };
  });
}
function outForm(pre) {
  /* pre.mode, pre.lim, pre.ok(dane): z czatu (10k), który może dotyczyć drugiego trybu; brak daty zostaje wtedy pusty */
  pre = pre || {};
  const M = pre.mode || MODE,
    RM = M === "s" ? SUMMER.R : WINTER.R,
    at = id => (M === "s" ? byIdS : byIdW)[id] || null;
  const ov = ovBox();
  SOC.ov = "outform";
  let pid = pre.pid || "",
    hk = pre.hike || "";
  const today = isoDay(new Date());
  ov.innerHTML = `<div class="card outf ok-form" style="width:min(480px,94vw);max-height:88vh;overflow:auto"><h3>${pre.trip ? "Zaproś innych na ten dzień" : "Stwórz wyjście"}</h3>${pre.trip ? `<div class="sub">Osoby z wyjazdu będą w wyjściu automatycznie; obcy zobaczą tylko wyjście i jego czat, nie wyjazd.</div>` : ""}
    <div class="fld"><label>${M === "s" ? "SZLAK" : "MIEJSCE"}</label><input id="outp" class="lin" placeholder="${M === "s" ? "Szukaj szlaku…" : "Szukaj miejsca…"}" autocomplete="off" value="${esc(hk || (pid ? (at(pid) || {}).n || "" : ""))}"><div id="outpr" class="small" style="margin-top:6px"></div></div>
    <div style="display:flex;gap:8px"><div class="fld" style="flex:1"><label>DATA</label><input id="outd" type="date" class="lin" ${pre.trip && pre.day ? `value="${pre.day}" disabled` : `min="${today}" value="${pre.day && pre.day >= today ? pre.day : pre.mode ? "" : today}"`}></div><div class="fld" style="flex:1"><label>LIMIT OSÓB</label><input id="outl" type="number" class="lin" min="2" max="50" value="${pre.lim || 6}"></div></div>
    <div class="fld"><label>DOŁĄCZANIE</label><select id="outj" class="sel"><option value="open">Otwarte dla wszystkich</option><option value="approval"${pre.join === "approval" ? " selected" : ""}>Na moje zatwierdzenie</option></select></div>
    <div class="fld"><label>OPIS</label><textarea id="outx" class="lin" rows="2" maxlength="300" placeholder="Plan, tempo, wymagania…"></textarea></div>
    <div style="display:flex;gap:8px"><div class="fld" style="flex:1;min-width:0"><label>GODZINA ZBIÓRKI</label><input id="outt" type="time" class="lin" step="300"></div><div class="fld" style="flex:1;min-width:0"><label>PUNKT ZBIÓRKI</label><input id="outm" class="lin" maxlength="180"></div></div><div class="small" style="margin:-4px 0 12px">Godzina i miejsce są widoczne po przyjęciu.</div>
    <div style="display:flex;gap:8px"><button class="btn" id="outc" style="flex:1">Anuluj</button><button class="btn pri" id="outs2" style="flex:1">Stwórz</button></div></div>`;
  const inp = $("outp"),
    res = $("outpr");
  const pickHit = (id, h) => {
    pid = id;
    hk = h || "";
    inp.value = h || (at(id) || {}).n || "";
    const r = at(id);
    res.innerHTML = "Wybrano ✓" + (h && r ? " · " + esc(r.n) : "");
  };
  inp.oninput = () => {
    const q = norm(inp.value.trim());
    pid = "";
    hk = "";
    res.innerHTML = "";
    if (q.length < 2) return;
    let hits;
    if (M === "s") {
      hits = [];
      for (const r of RM) {
        const hubHit = norm(r.n).includes(q);
        for (const h of r.hikes || []) {
          if (h.del) continue;
          if (hubHit || norm(h.n).includes(q)) hits.push({ id: r.id, h: h.n, t: h.n + " · " + r.n, c: r.c });
          if (hits.length >= 12) break;
        }
        if (hits.length >= 12) break;
      }
    } else
      hits = RM.filter(r => norm(r.n).includes(q) || norm(r.full || "").includes(q))
        .slice(0, 8)
        .map(r => ({ id: r.id, h: "", t: r.n, c: r.c }));
    res.innerHTML =
      hits
        .map((x, k) => `<button class="btn sm" style="margin:2px 4px 2px 0" data-k="${k}">${flag((x.c || "").split(",")[0])} ${esc(x.t)}</button>`)
        .join("") || "Brak wyników";
    res.querySelectorAll("[data-k]").forEach(
      b =>
        (b.onclick = () => {
          const x = hits[+b.dataset.k];
          pickHit(x.id, x.h);
        })
    );
  };
  $("outc").onclick = closeAccount;
  $("outs2").onclick = async () => {
    if (!pid || (M === "s" && !hk)) {
      toast(M === "s" ? "Wybierz szlak z listy." : "Wybierz miejsce z listy.");
      return;
    }
    const d = pre.trip && pre.day ? pre.day : $("outd").value;
    if (!d || d < today) {
      toast("Wybierz poprawną datę.");
      return;
    }
    $("outs2").disabled = true;
    const r = await socAct("create_outing", {
      pid,
      pmode: M,
      pday: d,
      pdescr: $("outx").value.trim(),
      plim: +$("outl").value || 6,
      pjoin: $("outj").value,
      pmeet: [$("outt").value ? "⏰ " + $("outt").value : "", $("outm").value.trim()].filter(Boolean).join(" · "),
      ptrip: pre.trip || null,
      ptday: pre.tday || null,
      phike: hk || null
    });
    if (!r) {
      $("outs2").disabled = false;
      return;
    }
    if (pre.ok) pre.ok({ pid, hike: hk, day: d, lim: Math.max(2, Math.min(50, +$("outl").value || 6)), join: $("outj").value });
    closeAccount();
    toast("Wyjście utworzone ✓");
    await loadOutings();
    if ($("v-wyjazdy").classList.contains("on")) renderTrips();
  };
}
async function outOpen(o) {
  OUT.open = o.id;
  OUT.cur = o;
  SOC.ov = "outing";
  const ov = ovBox();
  ov.innerHTML = `<div class="card" style="width:min(480px,94vw)"><div class="small">Ładowanie…</div></div>`;
  await outRefresh(o, true);
  clearInterval(OUT.poll);
  OUT.poll = setInterval(() => {
    if (SOC.ov !== "outing" || OUT.open !== o.id || document.hidden) {
      if (SOC.ov !== "outing") {
        clearInterval(OUT.poll);
        OUT.open = null;
      }
      return;
    }
    if (!SOC.live || ++OUT.tk2 % 17 === 0) outRefresh(o, false);
  }, 7000);
}
async function outRefresh(o, first) {
  const sb = store.sb,
    id = o.id,
    joined = o.mine || o.my_status === "joined";
  try {
    const mem = await sb.from("outing_members").select("*").eq("outing_id", id).order("created_at");
    if (mem.error) throw mem.error;
    let meet = "",
      msgs = [];
    if (joined) {
      const [a, b] = await Promise.all([
        sb.from("outing_meet").select("meet").eq("outing_id", id).maybeSingle(),
        sb.from("outing_messages").select("*").eq("outing_id", id).order("created_at", { ascending: false }).limit(80)
      ]);
      meet = (a.data && a.data.meet) || "";
      msgs = (b.data || []).reverse();
    }
    if (SOC.ov !== "outing" || OUT.open !== id) return;
    const ov = $("acctov"),
      old = ov && ov.querySelector("#outlog"),
      keep = old ? { top: old.scrollTop, bot: old.scrollHeight - old.scrollTop - old.clientHeight < 40 } : null;
    const typed = ov && ov.querySelector("#outmsg") ? ov.querySelector("#outmsg").value : "";
    ov.innerHTML = outDetail(o, mem.data || [], meet, msgs, joined);
    ov.querySelector(".card").scrollTop = 0;
    bindOutDetail(o);
    const lg = ov.querySelector("#outlog"),
      mi = ov.querySelector("#outmsg");
    if (mi) mi.value = typed;
    if (lg) lg.scrollTop = first || !keep || keep.bot ? lg.scrollHeight : keep.top;
  } catch (e) {
    if (first) {
      const ov = $("acctov");
      if (ov)
        ov.innerHTML = `<div class="card" style="width:min(480px,94vw)"><div class="small" style="color:var(--redt)">Nie udało się wczytać: ${esc(String((e && e.message) || e).slice(0, 90))}</div><button class="btn" id="outx0" style="width:100%;margin-top:12px">Zamknij</button></div>`;
      const b = $("outx0");
      if (b) b.onclick = closeAccount;
    }
  }
}
function outDetail(o, mem, meet, msgs, joined) {
  const p = outPlace(o.place_id),
    joinedM = mem.filter(m => m.status === "joined"),
    req = mem.filter(m => m.status === "requested");
  const av = u =>
    `<span class="odav" style="--pc:${pc(u)}">${esc(
      String(u || "?")
        .charAt(0)
        .toUpperCase()
    )}</span>`;
  const mm = /^⏰ (\d{1,2}:\d{2})(?: · )?([\s\S]*)$/.exec(meet || ""),
    mt = mm ? mm[1] : "",
    mp = mm ? mm[2] : meet;
  const reqs = o.mine
    ? req
        .map(
          m =>
            `<div class="odrq">${av(m.username)}<div class="odrt"><b>@${esc(m.username)}</b><div class="small">${m.msg ? esc(m.msg) : "prosi o dołączenie"}</div></div><button class="btn sm pri" data-ra="${esc(m.user_id)}">Przyjmij</button><button class="btn sm" data-rd="${esc(m.user_id)}" aria-label="Odrzuć">✕</button></div>`
        )
        .join("")
    : "";
  const chat = joined
    ? `<div class="odh">Czat</div><div id="outlog" class="odlog">${msgs.length ? msgs.map(m => `<div class="odm${m.user_id === store.uid ? " me" : ""}">${m.user_id === store.uid ? "" : `<b style="color:${pct(m.username)}">@${esc(m.username)}</b>`}<span>${esc(m.txt)}</span></div>`).join("") : `<div class="small odempty">Czat jest do głównych spraw (np. gdzie się spotykamy).</div>`}</div><div class="odsend"><input id="outmsg" class="lin" maxlength="500" placeholder="Wiadomość…"><button class="btn pri" id="outsend">Wyślij</button></div>`
    : "";
  const W = OUT.mode !== "s",
    names = joinedM.map(m => m.username);
  if (!names.length) names.push(o.owner_name);
  const cnt = Math.max(o.cnt || 0, names.length),
    mx = 8,
    stub = [...names, ...Array(Math.max(0, cnt - names.length)).fill("")].map(u => ({ u, on: 1 }));
  while (stub.length < o.lim) stub.push({ u: "", on: 0 });
  const more = stub.length > mx ? stub.length - mx + 1 : 0,
    show = more ? stub.slice(0, mx - 1) : stub,
    k = W ? ["alpy", "stok", "zermatt", "wioska"] : ["tatry", "laki", "droga", "beskidy"];
  return `<div class="card odw"><div class="odc1">${okSvg(k[okHash(o.id) % k.length], { m: W ? "w" : "s", p: W ? "z" : "d", W: 390, H: 220, seed: okHash(o.id) % 99 })}<button type="button" class="odx" id="outclose" aria-label="Zamknij">✕</button></div>
    <div class="odt1"><h3>${esc(outTitle(o))}</h3><div class="odwhen">${esc(outDate(o.day))}${mt ? ", " + esc(mt) : ""}</div>${outWhere(o) ? `<div class="odwh">${esc(outWhere(o))}</div>` : ""}
    ${o.descr ? `<div class="odd">${esc(o.descr)}</div>` : ""}
    <div class="odi"><div><span>${tr("Organizuje")}</span><b class="nick" data-u="${esc(o.owner_name)}">@${esc(o.owner_name)}</b></div><div><span>${tr("Zbiórka")}</span><b>${joined ? esc([mt, mp].filter(Boolean).join(", ")) || "–" : tr("po dołączeniu")}</b></div></div></div>
    <div class="odst" style="--n:${show.length + (more ? 1 : 0)}">${show.map(x => `<span class="${x.on ? "on" : ""}"${x.u ? ` data-u="${esc(x.u)}"` : ""}><i>${x.u ? esc(x.u) : tr(x.on ? "zajęte" : "wolne")}</i></span>`).join("")}${more ? `<span><i>+${more}</i></span>` : ""}</div>
    <div class="odt2">${outJoinable(o) ? `<button type="button" class="btn pri" id="outjoin">${o.join_mode === "open" ? "Dołącz" : "Poproś o dołączenie"}</button>` : ""}
    ${reqs ? `<div class="odh">Prośby o dołączenie</div>${reqs}` : ""}
    ${chat}
    ${o.mine ? `<button type="button" class="oddel" id="outdel">Usuń wyjście</button>` : joined || o.my_status === "requested" ? `<button type="button" class="oddel" id="outleave">${joined ? "Opuść wyjście" : "Wycofaj prośbę"}</button>` : ""}</div></div>`;
}
function bindOutDetail(o) {
  const ov = $("acctov"),
    g = id => ov.querySelector("#" + id);
  g("outclose").onclick = () => {
    OUT.open = null;
    closeAccount();
  };
  const send = async () => {
    const i = g("outmsg"),
      t = i.value.trim();
    if (!t) return;
    i.value = "";
    if (await socAct("send_outing_msg", { oid: o.id, ptxt: t })) outRefresh(o, true);
  };
  if (g("outsend")) {
    g("outsend").onclick = send;
    g("outmsg").onkeydown = e => {
      if (e.key === "Enter") send();
    };
  }
  ov.querySelectorAll("[data-ra],[data-rd]").forEach(
    b =>
      (b.onclick = async () => {
        b.disabled = true;
        const acc = !!b.dataset.ra;
        if (await socAct("respond_outing", { oid: o.id, uid: b.dataset.ra || b.dataset.rd, acc })) toast(acc ? "Przyjęto ✓" : "Odrzucono");
        outRefresh(o, false);
        loadOutings();
      })
  );
  if (g("outjoin")) g("outjoin").onclick = () => outJoin(o);
  if (g("outdel"))
    g("outdel").onclick = async () => {
      if (
        !(await dlgBox("Usunąć to wyjście razem z czatem?", [
          { t: "Anuluj", v: false },
          { t: "Usuń", v: true, pri: true }
        ]))
      )
        return;
      if (await socAct("delete_outing", { oid: o.id })) {
        OUT.open = null;
        closeAccount();
        toast("Usunięto");
        loadOutings();
      }
    };
  if (g("outleave"))
    g("outleave").onclick = async () => {
      if (await socAct("leave_outing", { oid: o.id })) {
        OUT.open = null;
        closeAccount();
        toast("Gotowe");
        loadOutings();
      }
    };
}
function dayPlace(t, d) {
  const it = (t.items || []).find(i => i.day === d && !i.custom && tripHike(i).r);
  if (it) {
    const z = tripHike(it);
    return { pid: z.r.id, hike: t.mode === "s" && z.h ? z.h.n : "" };
  }
  return { pid: t.mode === "w" && t.base ? t.base : "", hike: "" };
}
function outFromTrip(t, d) {
  if (!outOn()) {
    toast("Zaloguj się, żeby tworzyć wyjścia.");
    return;
  }
  const iso = dayISO(t.from, d);
  if (!iso) {
    toast("Ustaw datę początku wyjazdu.");
    return;
  }
  outForm({ pid: dayPlace(t, d).pid, hike: dayPlace(t, d).hike, day: iso, trip: t.shared ? t.id : null, tday: String(d) });
}
const outForDay = (t, d) => {
  const iso = dayISO(t.from, d);
  return iso ? OUT.list.find(o => o.trip_id === t.id && o.day === iso) || null : null;
};
function outDayBtn(t, d) {
  if (!t.from || !outOn() || (t.shared && t.owner !== store.uid)) return "";
  const o = outForDay(t, d),
    ic =
      '<svg class="i" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><circle cx="17" cy="9" r="2.4"/><path d="M17 14.3c2.3 0 4 1.6 4 4"/></svg>';
  const tip = o ? tr("Wyjście publiczne") + " · " + o.cnt + "/" + o.lim : tr("Wyjście publiczne: zaproś innych");
  return `<button class="tdout${o ? " on" : ""}" data-d="${d}" title="${esc(tip)}" aria-label="${esc(tip)}">${ic}${o ? `<i>${o.cnt}/${o.lim}</i>` : ""}</button>`;
}

/* tryb „wyjścia na mapie”: klik w miejsce pokazuje okienko z wyjściami w tym miejscu */
function outAt(id) {
  const L = OUT.list.filter(o => o.place_id === id);
  if (!L.length) return false;
  const p = outPlace(id);
  ovBox().innerHTML = `<div class="card" style="width:min(420px,94vw);max-height:80vh;overflow:auto"><h3>${esc(p ? p.n : outTitle(L[0]))}</h3><div class="sub">Wyjścia w tym miejscu</div>${L.map((o, i) => `<button type="button" class="btn outat" data-i="${i}" style="width:100%;margin-bottom:8px;text-align:left;display:block"><b>${esc(outTitle(o))}</b><div class="small">${esc(outDate(o.day))} · @${esc(o.owner_name)} · ${o.cnt}/${o.lim}</div></button>`).join("")}<div style="display:flex;gap:8px"><button class="btn" id="outatp" style="flex:1">Karta miejsca</button><button class="btn" id="outatx" style="flex:1">Zamknij</button></div></div>`;
  document.querySelectorAll(".outat").forEach(
    b =>
      (b.onclick = () => {
        closeAccount();
        outOpen(L[+b.dataset.i]);
      })
  );
  $("outatx").onclick = closeAccount;
  $("outatp").onclick = () => {
    closeAccount();
    const f = OUTF;
    if (f) f.out = false;
    mapOpen(id);
    if (f) f.out = true;
  };
  return true;
}
