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
              W ? r.k || "" : (r.hikes || []).map(h => h.n).join("; "),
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
  return { mode: MODE, visited: join("vis"), planned: join("plan"), places: parts.map(p => p.places).join("\n"), info: parts.map(p => p.info).join("\n") };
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
      h = r && !W ? (r.hikes || []).find(k => norm(k.n) === norm(String(x.hike || ""))) : null;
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
      return `<div style="padding:3px 0"><b>${esc(dayDate(P.from, i.day) || "Dzień " + i.day)}</b> · ${esc(i.n)}${P.mode === "s" ? ` <span class="small">${esc(r.n)}</span>` : ""}${km ? `<div class="small">${km > 150 ? "⚠ " : ""}ok. ${km} km od poprzedniego (w linii prostej)</div>` : ""}</div>`;
    })
    .join("");
  return `<div style="align-self:stretch;flex:none;padding:10px 12px;border-radius:14px;border:1px solid var(--line);background:var(--bg2)"><b>${esc(P.name)}</b>${rows}${P.skipped.length ? `<div class="small">Pominięte (brak w bazie): ${esc(P.skipped.join(", "))}</div>` : ""}<button class="btn pri aiadd" data-k="${k}" style="width:100%;margin-top:8px">${P.tid ? "✓ Dodano · otwórz wyjazd" : "Dodaj jako wyjazd"}</button></div>`;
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
function openAi() {
  ovBox().innerHTML = `<div class="card" style="width:min(440px,94vw)"><h3>Co polecasz?</h3><div class="sub">Czat testowy, widoczny tylko dla admina · ${MODE === "w" ? "narty" : "szlaki"}</div>
    <div id="ailog" style="height:min(46vh,360px);overflow-y:auto;display:flex;flex-direction:column;gap:8px;margin:8px 0"></div>
    <div style="display:flex;gap:8px"><input id="aiq" class="lin" style="flex:1" maxlength="300" placeholder="hej, co polecasz?"><button class="btn pri" id="ais">Wyślij</button></div>
    <button class="btn" id="aix" style="width:100%;margin-top:8px">Zamknij</button></div>`;
  $("aix").onclick = closeAccount;
  $("ais").onclick = aiSend;
  $("aiq").onkeydown = e => {
    if (e.key === "Enter") aiSend();
  };
  aiDraw();
}
function aiDraw() {
  const box = $("ailog");
  if (!box) return;
  const bubble = (t, me) =>
    `<div style="align-self:${me ? "flex-end" : "flex-start"};max-width:85%;padding:8px 12px;border-radius:14px;border:1px solid var(--line);background:${me ? "var(--accentbg)" : "var(--bg2)"};white-space:pre-wrap">${esc(t)}</div>`;
  box.innerHTML =
    AI.chat.map((m, k) => (m.t ? bubble(m.t, m.me) : "") + (m.plan ? aiPlanHtml(m.plan, k) : "")).join("") +
    (AI.busy ? `<div class="aidots" role="status" aria-label="Odpowiada"><i></i><i></i><i></i></div>` : "");
  box.querySelectorAll(".aiadd").forEach(
    b =>
      (b.onclick = () => {
        const P = AI.chat[b.dataset.k].plan;
        if (!P.tid) {
          aiAddTrip(P);
          aiDraw();
          return;
        }
        closeAccount();
        if (P.mode !== MODE) setMode(P.mode);
        show("wyjazdy");
        openTrip(P.tid);
      })
  );
  box.scrollTop = box.scrollHeight;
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
  const a = aiParsePlan(String(text || ""));
  AI.chat.push({ me: false, t: a.text, raw: text, plan: a.plan });
  if (a.plan && a.plan.add) aiAddTrip(a.plan);
  AI.busy = false;
  aiDraw();
}
