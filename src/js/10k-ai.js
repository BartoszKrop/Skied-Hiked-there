/* === testowy czatbot „Co polecasz?” (tylko admin; funkcja supabase/functions/ai-polecaj) === */
const AI = { chat: [], busy: false };
// tylko dane zbiorcze, publiczne i własne – bez nicków, wiadomości i miejsc zbiórki; zawsze oba tryby
async function aiContext() {
  await loadRatings().catch(() => {});
  const rpc = async (fn, args) => {
    try {
      return (await store.sb.rpc(fn, args)).data || [];
    } catch (e) {
      return [];
    }
  };
  const top = (L, n) => L.sort((a, b) => b[0] - a[0] || b[1] - a[1]).slice(0, n);
  const rank = (title, L) => (L.length ? `${title}: ` + L.map(x => x[2]).join("; ") : "");
  const parts = await Promise.all(
    ["w", "s"].map(async m => {
      const W = m === "w",
        ids = W ? byIdW : byIdS,
        rate = RATE[m] || {},
        com = {};
      const [stats, outs] = await Promise.all([rpc("get_community_stats", { md: m }), rpc("list_outings", { pmode: m })]);
      stats.forEach(x => (com[x.place_id] = { v: +x.visited, p: +x.planned }));
      const vis = [],
        plan = [],
        cc = new Set(),
        seasons = {};
      let days = 0,
        km = 0,
        vmax = 0;
      Object.entries(W ? wVisits : sVisits).forEach(([id, v]) => {
        const r = ids[id];
        if (!r || !v) return;
        if (v.s === "p") plan.push(r.n);
        if (v.s !== "v") return;
        cc.add(r.c);
        const when = (v.stays || []).map(s => {
          const d = +s.d || 0,
            k = +s.km || 0;
          days += d;
          km += k;
          vmax = Math.max(vmax, +s.vm || 0);
          if (W && s.y) {
            const y = s.m && +s.m < 9 ? +s.y - 1 : +s.y,
              key = s.m ? `${y}/${String(y + 1).slice(2)}` : `${s.y} (bez miesiąca)`,
              z = (seasons[key] = seasons[key] || { d: 0, km: 0 });
            z.d += d;
            z.km += k;
          }
          return [s.m ? s.m + "." : "", s.y || "", d ? ` ${d} dni` : "", k ? ` ${Math.round(k)} km` : "", s.vm ? ` max ${s.vm} km/h` : ""].join("");
        });
        vis.push(r.n + (v.r ? ` (${v.r}/5)` : "") + (when.length ? ` [${when.join(", ")}]` : ""));
      });
      const info = [
        `== ${W ? "NARTY" : "SZLAKI"} ==`,
        `MOJE STATYSTYKI: odwiedzone ${vis.length}, planowane ${plan.length}, krajów ${cc.size}` +
          (W ? `, dni na nartach ${days}, km ${Math.round(km)}, max ${vmax} km/h` : ""),
        W
          ? "MOJE SEZONY: " +
            Object.entries(seasons)
              .map(([s, z]) => `${s}: ${z.d} dni, ${Math.round(z.km)} km`)
              .join("; ")
          : "",
        rank(
          "RANKING NAJWYŻEJ OCENIANE",
          top(
            Object.entries(rate)
              .filter(([id, q]) => ids[id] && q.n)
              .map(([id, q]) => [+q.a, q.n, `${ids[id].n} ${(+q.a).toFixed(1)} (${q.n})`]),
            15
          )
        ),
        rank(
          "RANKING NAJPOPULARNIEJSZE (ile osób było)",
          top(
            Object.entries(com)
              .filter(([id, c]) => ids[id] && c.v)
              .map(([id, c]) => [c.v, c.p, `${ids[id].n} ${c.v}`]),
            15
          )
        ),
        W
          ? ""
          : rank(
              "NAJWYŻEJ OCENIANE SZLAKI",
              top(
                Object.entries(RATEH || {}).flatMap(([id, H]) =>
                  ids[id] ? Object.entries(H).map(([h, q]) => [+q.a, q.n, `${h} – ${ids[id].n} ${(+q.a).toFixed(1)} (${q.n})`]) : []
                ),
                20
              )
            ),
        "OTWARTE WYJŚCIA: " +
          (outs
            .filter(o => ids[o.place_id])
            .slice(0, 40)
            .map(o => `${o.day} ${ids[o.place_id].n}${o.hike ? " – " + o.hike : ""}, osób ${o.cnt}/${o.lim}`)
            .join("; ") || "brak")
      ]
        .filter(Boolean)
        .join("\n");
      const places =
        (W
          ? "== OŚRODKI: nazwa|kraj|km tras|najwyższy punkt|ocena|ile było|ile planuje ==\n"
          : "== MIEJSCA ZE SZLAKAMI: nazwa|kraj|liczba szlaków||ocena|ile było|ile planuje ==\n") +
        (W ? WINTER.R : SUMMER.R)
          .map(r => {
            const q = rate[r.id],
              c = com[r.id];
            return [
              r.n,
              r.c,
              isFinite(r.y) && isFinite(r.x) ? `${(+r.y).toFixed(1)},${(+r.x).toFixed(1)}` : "",
              W
                ? r.k || ""
                : (r.hikes || [])
                    .filter(h => !h.del)
                    .map(h => h.n + aiTag(h))
                    .join("; ") + (RT_STARTS[r.id] ? " /STARTY: " + RT_STARTS[r.id].map(x => x[0]).join("; ") : ""),
              W && r.e ? r.e + " m" : "",
              q && q.n ? `ocena ${(+q.a).toFixed(1)} z ${q.n}` : "",
              c && c.v ? `byli ${c.v}` : "",
              c && c.p ? `planują ${c.p}` : ""
            ].join("|");
          })
          .join("\n");
      return { info, places, vis: vis.join("; "), plan: plan.join("; "), tag: W ? "narty" : "szlaki" };
    })
  );
  const join = k =>
    parts
      .map(p => (p[k] ? `${p.tag}: ${p[k]}` : ""))
      .filter(Boolean)
      .join("\n");
  return {
    mode: MODE,
    taste: aiTaste(),
    visited: join("vis"),
    planned: join("plan"),
    places: parts.map(p => p.places).join("\n"),
    info: parts.map(p => p.info).join("\n")
  };
}
// propozycja wyjazdu: model dopisuje na końcu „PLAN: {json}”; aplikacja sama dopasowuje nazwy do bazy i zapisuje wyjazd
function aiParsePlan(text) {
  const i = text.indexOf("PLAN:");
  if (i < 0) return { text, plan: null };
  const head = text.slice(0, i).trim(),
    tail = text.slice(i + 5);
  let j;
  try {
    j = JSON.parse(tail.slice(tail.indexOf("{"), tail.lastIndexOf("}") + 1));
  } catch (e) {
    return { text: head || "Nie udało się odczytać planu, poproś jeszcze raz.", plan: null };
  }
  const W = j.mode === "w",
    L = W ? WINTER.R : SUMMER.R,
    date = d => (/^\d{4}-\d\d-\d\d$/.test(d || "") ? d : ""),
    items = [],
    skipped = [];
  (Array.isArray(j.items) ? j.items : []).slice(0, 60).forEach(x => {
    const r = L.find(p => norm(p.n) === norm(String(x.place || ""))),
      h = r && !W ? (r.hikes || []).find(k => norm(k.n) === norm(aiBare(x.hike))) : null;
    if (!r || (!W && !h)) return skipped.push(String(x.hike || x.place || "?"));
    items.push({ p: r.id, n: W ? r.n : h.n, day: Math.max(1, Math.min(21, Math.round(+x.day) || 1)) });
  });
  const plan = items.length
    ? { mode: W ? "w" : "s", name: String(j.name || "Wyjazd").slice(0, 60), from: date(j.from), to: date(j.to), items, skipped, add: j.add === true }
    : null;
  return { text: head, plan };
}
const aiPlace = (P, i) => (P.mode === "w" ? byIdW : byIdS)[i.p];
function aiKm(a, b) {
  const R = Math.PI / 180,
    h = Math.sin(((b.y - a.y) * R) / 2) ** 2 + Math.cos(a.y * R) * Math.cos(b.y * R) * Math.sin(((b.x - a.x) * R) / 2) ** 2;
  return Math.round(12742 * Math.asin(Math.sqrt(h)));
}
function aiPlanHtml(P, k) {
  let prev = null;
  const rows = P.items
    .slice()
    .sort((a, b) => a.day - b.day)
    .map(i => {
      const r = aiPlace(P, i),
        km = prev && prev.id !== r.id ? aiKm(prev, r) : 0;
      prev = r;
      return `<div style="padding:3px 0"><b>${esc(dayDate(P.from, i.day) || "Dzień " + i.day)}</b> · ${P.mode === "w" ? aiLink("w", r, i.n) : esc(i.n)}${P.mode === "s" ? ` <span class="small">${aiLink(P.mode, r, r.n)}</span>` : ""}${km ? `<div class="small">${km > 150 ? IC.warn + " " : ""}ok. ${km} km od poprzedniego (w linii prostej)</div>` : ""}</div>`;
    })
    .join("");
  return `<div class="aic"><b>${esc(P.name)}</b>${rows}${P.skipped.length ? `<div class="small">Pominięte (brak w bazie): ${esc(P.skipped.join(", "))}</div>` : ""}${rtFromPlan(P) ? `<button type="button" class="btn airt" data-k="${k}">Otwórz w kreatorze trasy</button>` : ""}<button type="button" class="btn aip aiadd" data-k="${k}">${P.tid ? "✓ Dodano · otwórz wyjazd" : "Dodaj jako wyjazd"}</button></div>`;
}
function aiAddTrip(P) {
  if (P.tid) return;
  const at = Date.now(),
    x = { id: newTripId(), name: P.name, from: P.from, to: P.to, note: "", dn: {}, costs: [], pack: [], cur: "zł", mode: P.mode };
  x.items = P.items.map((i, n) => Object.assign({ p: i.p, n: i.n, day: i.day, at: at + n }, P.mode === "w" ? { m: "w" } : {}));
  TRIPS.unshift(x);
  P.tid = x.id;
  tripSave();
  renderTrips();
  toast("Dodano wyjazd: " + P.name + (P.mode !== MODE ? ` (tryb ${P.mode === "w" ? "narty" : "szlaki"})` : ""));
}
// wizyty: model dopisuje „VISIT: {json}”, zapis dopiero po przycisku
function aiParseVisit(text) {
  const i = text.indexOf("VISIT:");
  if (i < 0) return { text, visit: null };
  const tail = text.slice(i + 6),
    end = tail.lastIndexOf("}");
  let j;
  try {
    j = JSON.parse(tail.slice(tail.indexOf("{"), end + 1));
  } catch (e) {
    return { text: text.slice(0, i).trim() || "Nie udało się odczytać wizyty, napisz jeszcze raz.", visit: null };
  }
  const W = j.mode === "w",
    L = W ? WINTER.R : SUMMER.R,
    num = (v, max) => Math.min(max, Math.max(0, Math.round(+v) || 0)),
    items = [],
    skipped = [];
  (Array.isArray(j.items) ? j.items : []).slice(0, 20).forEach(x => {
    const r = L.find(p => norm(p.n) === norm(String(x.place || ""))),
      hi = r && !W && x.hike ? (r.hikes || []).findIndex(k => !k.del && norm(k.n) === norm(String(x.hike))) : -1;
    if (!r || (!W && x.hike && hi < 0)) return skipped.push(String(x.hike || x.place || "?"));
    const date = /^\d{4}(-\d\d(-\d\d)?)?$/.test(x.date || "") ? x.date : "";
    items.push({ id: r.id, hi, date, days: num(x.days, 99), km: num(x.km, 9999), vm: num(x.vmax, 250), rating: num(x.rating, 5) });
  });
  return { text: (text.slice(0, i) + tail.slice(end + 1)).trim(), visit: items.length || skipped.length ? { mode: W ? "w" : "s", items, skipped } : null };
}
/* TRASA: model układa kolejność punktów w jednym miejscu (linia ROUTE: {json}); zapis tylko w podglądzie po „Zobacz trasę” */
function aiParseRoute(text) {
  const i = text.indexOf("ROUTE:");
  if (i < 0) return { text, route: null };
  const tail = text.slice(i + 6),
    end = tail.lastIndexOf("}");
  let j;
  try {
    j = JSON.parse(tail.slice(tail.indexOf("{"), end + 1));
  } catch (e) {
    return { text: text.slice(0, i).trim() || "Nie udało się odczytać trasy, poproś jeszcze raz.", route: null };
  }
  const head = (text.slice(0, i) + tail.slice(end + 1)).trim(),
    r = SUMMER.R.find(p => norm(p.n) === norm(String(j.place || "")));
  if (!r || !r.hikes) return { text: head, route: null };
  const pool = rtPool(r),
    clean = v => norm(aiBare(v).replace(/\s*\([^)]*\)/g, "")),
    keys = [],
    skipped = [];
  (Array.isArray(j.points) ? j.points : []).slice(0, RT_MAX).forEach(n => {
    const x = pool.find(p => p.ll && clean(p.n) === clean(n));
    if (x) keys.push(x.k);
    else skipped.push(String(n));
  });
  const h = Math.max(0, Math.min(24, +j.hours || 0));
  return { text: head, route: keys.length > 1 ? { rid: r.id, keys, skipped, hours: h, name: String(j.name || "Trasa").slice(0, 60) } : null };
}
/* czas tylko orientacyjnie, w pełnych godzinach (dokładny liczy Mapy.com) */
const aiHours = h => {
  const a = Math.max(1, Math.floor(h)),
    b = Math.max(1, Math.ceil(h));
  return h > 0 ? "ok. " + (a === b ? a : a + "–" + b) + " h" : "";
};
function aiRouteHtml(R, k) {
  const r = byIdS[R.rid],
    rows = R.keys.map((key, i) => `<div>${i + 1}. ${esc(((rtFind(r, key) || {}).n || "").replace(/\s*\([^)]*\)/g, ""))}</div>`).join("");
  return `<div class="aic"><b>${esc(R.name)}</b><div class="small">${esc(r.n)}${R.hours ? " · " + aiHours(R.hours) : ""}</div>${rows}${R.skipped.length ? `<div class="small">Pominięte (brak w bazie): ${esc(R.skipped.join(", "))}</div>` : ""}<button type="button" class="btn aip airv" data-k="${k}">Zobacz trasę</button><a class="btn" target="_blank" rel="noopener" href="${esc(rtUrl(r, R.keys))}">Otwórz w Mapy.com ${IC.ne}</a></div>`;
}
/* okno otwarte z czatu (trasa, formularz wyjścia): zamknięcie wraca do czatu w to samo miejsce (closeAccount → aiBack) */
const aiLeave = () => (AI.rb = { top: $("ailog") ? $("ailog").scrollTop : 0 });
function aiBack() {
  const b = AI.rb,
    ov = $("acctov");
  AI.rb = null;
  if (!b || !ov || !ov.querySelector(".rtv,.rtc,.outf")) return false;
  SOC.ov = "";
  openAi(b.top);
  return true;
}
/* podgląd niczego nie zapisuje i nie zmienia trybu; zapis dopiero przyciskiem w środku */
function aiShowRoute(R) {
  const r = byIdS[R.rid];
  if (!r || RO) return;
  aiLeave();
  if (R.tid && rtList(r.id).some(t => t.id === R.tid)) return rtView(r, R.tid);
  rtView(r, "", { draft: { p: R.keys, name: R.name, ok: id => (R.tid = id) } });
}
/* WYJŚCIE: model dopisuje „OUT: {json}”; aplikacja sprawdza miejsce, datę i limit, a tworzy dopiero po przycisku */
function aiParseOut(text) {
  const at = /(^|\n)[ \t]*OUT:\s*\{/.exec(text);
  if (!at) return { text, out: null };
  const i = at.index + at[0].length - 1,
    end = text.indexOf("}", i),
    left = (text.slice(0, at.index) + (end < 0 ? "" : "\n" + text.slice(end + 1))).trim();
  let j;
  try {
    j = JSON.parse(text.slice(i, end + 1));
  } catch (e) {
    return { text: left || "Nie udało się odczytać wyjścia, napisz jeszcze raz.", out: null };
  }
  const W = j.mode === "w",
    str = v => (typeof v === "string" ? v.trim() : ""),
    r = (W ? WINTER.R : SUMMER.R).find(p => !p.del && norm(p.n) === norm(str(j.place))),
    h = r && !W ? (r.hikes || []).find(k => !k.del && norm(k.n) === norm(str(j.hike))) : null,
    d = str(j.date),
    t = /^\d{4}-\d\d-\d\d$/.test(d) ? new Date(d + "T12:00:00") : null,
    n = Number(j.people);
  return {
    text: left,
    out: {
      mode: W ? "w" : "s",
      pid: r ? r.id : "",
      hike: h ? h.n : "",
      asked: (str(j.hike) || str(j.place)).slice(0, 80),
      day: t && !isNaN(t) && isoDay(t) === d ? d : "",
      lim: Number.isInteger(n) && n >= 2 && n <= 50 ? n : 0
    }
  };
}
/* czego brakuje; data liczona przy każdym użyciu, bo czat może być otwarty po północy. Dalej niż rok naprzód = pomyłka modelu */
function aiOutBad(O) {
  const a = new Date(),
    b = new Date(a.getFullYear() + 1, a.getMonth(), a.getDate());
  return {
    place: !O.pid || (O.mode === "s" && !O.hike),
    day: !O.day ? "Brak daty" : O.day < isoDay(a) ? "Data już minęła" : O.day > isoDay(b) ? "Zbyt odległa data" : "",
    lim: !O.lim
  };
}
function aiOutHtml(O, k) {
  const r = (O.mode === "w" ? byIdW : byIdS)[O.pid],
    bad = O.done ? {} : aiOutBad(O),
    no = t => `<span class="aino">${t}</span>`,
    row = (n, v) => `<div class="aior"><span>${n}</span><b>${v}</b></div>`,
    miss = bad.place || bad.day || bad.lim;
  return `<div class="aic"><b>Nowe wyjście</b>${row("Miejsce", r ? esc(r.n) : no("Brak w bazie"))}${
    O.mode === "s" && (r || O.asked) ? row("Szlak", O.hike ? esc(O.hike) : no("Brak w bazie")) : ""
  }${row("Data", bad.day ? no(bad.day) : esc(outDate(O.day)))}${row("Limit osób", bad.lim ? no("Brak liczby") : O.lim)}${row("Dołączanie", O.join === "approval" ? "Na moje zatwierdzenie" : "Otwarte dla wszystkich")}${
    O.done
      ? `<button type="button" class="btn" disabled>✓ Utworzono</button>`
      : miss
        ? `<button type="button" class="btn aip aioe" data-k="${k}">Uzupełnij</button>`
        : `<button type="button" class="btn aip aioy" data-k="${k}"${O.busy ? " disabled" : ""}>Utwórz wyjście</button><button type="button" class="btn aioe" data-k="${k}"${O.busy ? " disabled" : ""}>Zmień</button>`
  }</div>`;
}
async function aiMakeOut(O) {
  const bad = aiOutBad(O);
  if (O.done || O.busy || RO || bad.place || bad.day || bad.lim) return aiDraw(true);
  if (!outOn()) return toast("Zaloguj się, żeby tworzyć wyjścia.");
  O.busy = true;
  aiDraw(true);
  const ok = await socAct("create_outing", {
    pid: O.pid,
    pmode: O.mode,
    pday: O.day,
    pdescr: "",
    plim: O.lim,
    pjoin: "open",
    pmeet: "",
    ptrip: null,
    ptday: null,
    phike: O.hike || null
  });
  O.busy = false;
  if (ok) {
    O.done = true;
    toast("Wyjście utworzone ✓");
    loadOutings();
  }
  aiDraw(true);
}
function aiEditOut(O) {
  if (!outOn()) return toast("Zaloguj się, żeby tworzyć wyjścia.");
  aiLeave();
  const bad = aiOutBad(O);
  outForm({ mode: O.mode, pid: O.pid, hike: O.hike, day: bad.day ? "" : O.day, lim: O.lim, ok: x => Object.assign(O, x, { done: true }) });
}
function aiVisitHtml(V, k) {
  const W = V.mode === "w",
    rows = V.items
      .map(x => {
        const r = (W ? byIdW : byIdS)[x.id],
          info = [
            x.date ? x.date.split("-").reverse().join(".") : "bez daty",
            W && x.days ? `${x.days} dni` : "",
            W && x.km ? `${x.km} km` : "",
            W && x.vm ? `max ${x.vm} km/h` : "",
            x.rating ? `ocena ${x.rating}/5` : ""
          ]
            .filter(Boolean)
            .join(" · ");
        return `<div style="padding:3px 0">${aiLink(V.mode, r, r.n)}${x.hi >= 0 ? ` – ${esc(r.hikes[x.hi].n)}` : ""}<div class="small">${esc(info)}</div></div>`;
      })
      .join("");
  return `<div class="aic"><b>${W ? "Wizyta na nartach" : "Wizyta w górach"}</b>${rows}${V.skipped.length ? `<div class="small">Pominięte (brak w bazie): ${esc(V.skipped.join(", "))}</div>` : ""}${V.items.length ? `<button type="button" class="btn aip aivis" data-k="${k}"${V.done ? " disabled" : ""}>${V.done ? "✓ Zapisano" : "Zapisz wizytę"}</button>` : ""}</div>`;
}
function aiSaveVisit(V) {
  if (V.done || RO) return;
  const W = V.mode === "w",
    all = W ? wVisits : sVisits;
  V.items.forEach(x => {
    const e = all[x.id] || (all[x.id] = newEntry("v"));
    e.s = "v";
    e.stays = e.stays || [];
    const [y = "", m = ""] = x.date.split("-");
    if (x.hi >= 0) {
      e.done = e.done || {};
      e.done[x.hi] = 1;
      if (e.hp) delete e.hp[x.hi];
      if (x.rating) (e.hr = e.hr || {})[x.hi] = x.rating;
      if (x.date) {
        e.hd = e.hd || {};
        e.hd[x.hi] = [...new Set([...hikeDates(e.hd[x.hi]), x.date])].join(",");
      }
      return;
    }
    if (x.rating) e.r = x.rating;
    if (!y) return;
    const st = { y, m, d: W ? x.days || (x.date.length === 10 ? 1 : 0) : 0 };
    if (W && x.km) st.km = x.km;
    if (W && x.vm) st.vm = x.vm;
    e.stays = sortStays([...e.stays, st]);
  });
  V.done = true;
  scheduleSave();
  renderAll();
  toast("Zapisano wizytę");
}
// nazwy miejsc w odpowiedzi: model pisze [[n:Nazwa|tekst]] (narty) lub [[s:Nazwa|tekst]] (szlaki)
const aiLink = (m, r, t) =>
  `<button type="button" class="aiplace" data-m="${m}" data-id="${esc(r.id)}" style="all:unset;cursor:pointer;color:var(--acctx);text-decoration:underline">${esc(t)}</button>`;
function aiRich(t) {
  return esc(t).replace(/\[\[(?:([ns]):)?([^\]|]+)(?:\|([^\]]+))?\]\]/g, (all, m, name, shown) => {
    const un = x =>
        x
          .replace(/&amp;/g, "&")
          .replace(/&#39;/g, "'")
          .replace(/&quot;/g, '"')
          .replace(/&lt;/g, "<")
          .replace(/&gt;/g, ">"),
      key = norm(un(name));
    const order = m === "n" ? ["w", "s"] : m === "s" ? ["s", "w"] : MODE === "w" ? ["w", "s"] : ["s", "w"];
    for (const md of order) {
      const r = (md === "w" ? WINTER.R : SUMMER.R).find(p => norm(p.n) === key);
      if (r) return aiLink(md, r, un(shown || name));
    }
    return shown || name;
  });
}
// po zamknięciu karty otwartej z czatu wróć do czatu; nie wracaj, gdy karta zamknęła się, bo użytkownik poszedł gdzie indziej
function aiReturn() {
  const b = AI.back;
  if (!b) return;
  AI.back = null;
  setTimeout(() => {
    const ov = $("acctov");
    if (curId || MODE !== b.mode || document.querySelector(".view.on")?.id !== b.view) return;
    if (ov && ov.style.display === "flex" && !ov.classList.contains("out")) return;
    if (MODE !== b.prev) setMode(b.prev);
    openAi(b.top);
  }, 230);
}
function openAi(top) {
  ovBox().innerHTML = `<div class="card" style="width:min(440px,94vw)"><h3>Co polecasz?</h3>
    <div id="ailog" style="min-height:96px;max-height:min(46vh,360px);overflow-y:auto;display:flex;flex-direction:column;gap:8px;margin:8px 0"></div>
    <div style="display:flex;gap:8px"><input id="aiq" class="lin" style="flex:1;min-width:0" maxlength="300" aria-label="Wiadomość" placeholder="hej, co polecasz?"><button class="btn" id="ais">Wyślij</button></div>
    <button class="btn" id="aix" style="width:100%;margin-top:8px">Zamknij</button></div>`;
  $("aix").onclick = closeAccount;
  $("ais").onclick = aiSend;
  $("aiq").onkeydown = e => {
    if (e.key === "Enter") aiSend();
  };
  aiDraw();
  if (top != null) $("ailog").scrollTop = top;
}
/* keep: przerysowanie po stuknięciu w kartę, bez przewijania */
function aiDraw(keep) {
  const box = $("ailog");
  if (!box) return;
  const top = box.scrollTop;
  const bubble = (t, me) =>
    `<div style="align-self:${me ? "flex-end" : "flex-start"};max-width:85%;padding:8px 12px;border-radius:var(--r2);border:1px solid var(--line);background:${me ? "var(--accentbg)" : "var(--bg2)"};white-space:pre-wrap">${me ? esc(t) : aiRich(t)}</div>`;
  box.innerHTML =
    AI.chat
      .map(
        (m, k) =>
          (m.t ? bubble(m.t, m.me) : "") +
          (m.plan ? aiPlanHtml(m.plan, k) : "") +
          (m.visit ? aiVisitHtml(m.visit, k) : "") +
          (m.route ? aiRouteHtml(m.route, k) : "") +
          (m.out ? aiOutHtml(m.out, k) : "")
      )
      .join("") + (AI.busy ? `<div class="aidots" role="status" aria-label="Odpowiada"><i></i><i></i><i></i></div>` : "");
  box.querySelectorAll(".aivis").forEach(
    b =>
      (b.onclick = () => {
        aiSaveVisit(AI.chat[b.dataset.k].visit);
        aiDraw(true);
      })
  );
  box.querySelectorAll(".airv").forEach(b => (b.onclick = () => aiShowRoute(AI.chat[b.dataset.k].route)));
  box.querySelectorAll(".aiplace").forEach(
    b =>
      (b.onclick = () => {
        const back = { prev: MODE, mode: b.dataset.m, top: box.scrollTop };
        leaveAccount();
        if (b.dataset.m !== MODE) setMode(b.dataset.m);
        openSheet(b.dataset.id);
        back.view = document.querySelector(".view.on")?.id;
        AI.back = back;
      })
  );
  box.querySelectorAll(".airt").forEach(
    b =>
      (b.onclick = () => {
        const x = rtFromPlan(AI.chat[b.dataset.k].plan);
        if (MODE !== "s") setMode("s");
        leaveAccount();
        openSheet(x.r.id);
        rtBuild(x.r, x.p);
      })
  );
  box.querySelectorAll(".aiadd").forEach(
    b =>
      (b.onclick = () => {
        const P = AI.chat[b.dataset.k].plan;
        if (!P.tid) {
          aiAddTrip(P);
          aiDraw(true);
          return;
        }
        leaveAccount();
        if (P.mode !== MODE) setMode(P.mode);
        show("wyjazdy");
        openTrip(P.tid);
      })
  );
  box.querySelectorAll(".aioy").forEach(b => (b.onclick = () => aiMakeOut(AI.chat[b.dataset.k].out)));
  box.querySelectorAll(".aioe").forEach(b => (b.onclick = () => aiEditOut(AI.chat[b.dataset.k].out)));
  /* jeden pełny przycisk: działanie z ostatniej odpowiedzi, a gdy go nie ma, „Wyślij” */
  const hot = [...box.querySelectorAll(".aip:not(:disabled)")].filter(b => +b.dataset.k === AI.chat.length - 1).pop();
  if (hot) hot.classList.add("pri");
  $("ais").classList.toggle("pri", !hot);
  box.scrollTop = keep ? top : box.scrollHeight;
}
async function aiSend() {
  const inp = $("aiq"),
    q = inp.value.trim();
  if (!q || AI.busy || !store.sb) return;
  inp.value = "";
  AI.chat.push({ me: true, t: q });
  AI.busy = true;
  aiDraw();
  let text = "";
  try {
    const d = new Date(),
      today = dayISO(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`, 1),
      chat = AI.chat.slice(-8).map(m => ({ me: m.me, t: m.raw || m.t }));
    const { data, error } = await store.sb.functions.invoke("ai-polecaj", { body: { ...(await aiContext()), today, chat } });
    text = error ? "Nie udało się połączyć z funkcją ai-polecaj (czy jest wdrożona?)." : data.text || data.error;
  } catch (e) {
    text = "Błąd połączenia.";
  }
  const o = aiParseOut(String(text || "")),
    v = aiParseVisit(o.text),
    a = aiParsePlan(v.text),
    ro = aiParseRoute(a.text);
  AI.chat.push({ me: false, t: ro.text, raw: text, plan: a.plan, visit: v.visit, route: ro.route, out: o.out });
  if (a.plan && a.plan.add) aiAddTrip(a.plan);
  AI.busy = false;
  aiDraw();
}
